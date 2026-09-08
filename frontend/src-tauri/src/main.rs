// Prevents an extra console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::process::{Child, Command};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager, RunEvent, State, WebviewUrl, WebviewWindowBuilder};

/// Preferred API port. Keep in sync with backend/run_backend.py and
/// frontend/src/api.ts (the TS constant is only the fallback when this side
/// didn't inject one).
const PREFERRED_PORT: u16 = 18473;

/// Tried in order when the preferred port is unusable (a foreign process is
/// listening on it, or our sidecar could not bind). The winner is injected
/// into the webview as `window.__SMRITI_API_BASE__` before any page script
/// runs, so the UI follows automatically.
const FALLBACK_PORTS: [u16; 3] = [18474, 18475, 18476];

/// Sidecar binary relative to the bundle's resource dir.
const BACKEND_EXE: &str = "backend/smriti-backend.exe";
/// Browser extension folder relative to the resource dir.
const EXTENSION_DIR: &str = "extension";

/// How long we hold the window closed waiting for the engine's first breath.
/// Cold PyInstaller starts (AV scans, import-heavy modules) can take a while;
/// past this the UI opens and its own probe loop takes over.
const PRE_WINDOW_WAIT: Duration = Duration::from_secs(15);

/// Marker inside the JSON returned by /api/setup/status — proves the server
/// on the port is actually Smriti and not some unrelated dev server.
const IDENTITY_MARKER: &str = "\"app\":\"smriti\"";

/// CREATE_NO_WINDOW — keeps the sidecar from flashing a console window.
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

struct BackendChild(Mutex<Option<Child>>);

enum PortState {
    /// A Smriti engine is already answering here — reuse it.
    SmritiAlive,
    /// Something else owns this port — never adopt it.
    Foreign,
    /// Nothing listening — a candidate for spawning our sidecar.
    Free,
}

fn log(app: &AppHandle, message: &str) {
    let Ok(dir) = app.path().app_log_dir() else { return };
    let _ = std::fs::create_dir_all(&dir);
    let Ok(mut file) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(dir.join("Smriti.log"))
    else {
        return;
    };
    let now = chrono::Local::now();
    let _ = writeln!(
        file,
        "[{}][{}][app_lib][INFO] {}",
        now.format("%Y-%m-%d"),
        now.format("%H:%M:%S"),
        message
    );
}

fn startup_pref_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("startup.json"))
}

fn load_startup_choice(app: &AppHandle) -> Option<bool> {
    let path = startup_pref_path(app).ok()?;
    let text = std::fs::read_to_string(path).ok()?;
    serde_json::from_str::<bool>(&text).ok()
}

fn save_startup_choice(app: &AppHandle, enabled: bool) -> Result<(), String> {
    let path = startup_pref_path(app)?;
    std::fs::write(path, serde_json::to_string(&enabled).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(windows)]
fn set_windows_startup(enabled: bool) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_value = format!("\"{}\"", exe.display());
    let mut cmd = Command::new("reg");
    if enabled {
        cmd.args([
            "add",
            "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
            "/v",
            "Smriti",
            "/t",
            "REG_SZ",
            "/d",
            &exe_value,
            "/f",
        ]);
    } else {
        cmd.args([
            "delete",
            "HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
            "/v",
            "Smriti",
            "/f",
            ]);
    }
    let status = cmd
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .status()
        .map_err(|e| e.to_string())?;

    if !status.success() {
        if !enabled {
            return Ok(());
        }
        return Err(format!("windows startup registration failed with exit code {:?}", status.code()));
    }

    Ok(())
}

#[cfg(not(windows))]
fn set_windows_startup(_enabled: bool) -> Result<(), String> {
    Ok(())
}

#[cfg(windows)]
fn prompt_startup_permission() -> bool {
    let output = Command::new("powershell")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            "$answer = [System.Windows.Forms.MessageBox]::Show('Allow Smriti to start automatically when Windows starts and launch its memory backend in the background?', 'Smriti', [System.Windows.Forms.MessageBoxButtons]::YesNo, [System.Windows.Forms.MessageBoxIcon]::Question); if ($answer -eq [System.Windows.Forms.DialogResult]::Yes) { 'YES' } else { 'NO' }",
        ])
        .output();

    match output {
        Ok(result) => {
            let stdout = String::from_utf8_lossy(&result.stdout).trim().to_string();
            stdout == "YES"
        }
        Err(_) => false,
    }
}

#[cfg(not(windows))]
fn prompt_startup_permission() -> bool {
    false
}

fn ensure_startup_permission(app: &AppHandle) -> bool {
    if let Some(saved) = load_startup_choice(app) {
        let _ = set_windows_startup(saved);
        return saved;
    }

    let enabled = prompt_startup_permission();

    if let Err(err) = save_startup_choice(app, enabled) {
        log(app, &format!("failed to persist startup preference: {err}"));
    }

    if let Err(err) = set_windows_startup(enabled) {
        log(app, &format!("failed to update Windows startup registration: {err}"));
    }

    enabled
}

/// Ask `port` who it is by fetching /api/setup/status over a raw socket.
/// No HTTP client dependency needed for one GET.
fn probe_port(port: u16) -> PortState {
    let Ok(addr): Result<SocketAddr, _> = format!("127.0.0.1:{port}").parse() else {
        return PortState::Free;
    };
    let mut stream = match TcpStream::connect_timeout(&addr, Duration::from_millis(800)) {
        Ok(s) => s,
        Err(_) => return PortState::Free,
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(1200)));
    let request =
        format!("GET /api/setup/status HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n");
    if stream.write_all(request.as_bytes()).is_err() {
        return PortState::Foreign;
    }
    let mut response = String::new();
    // Read errors are fine mid-body; whatever arrived decides.
    let _ = stream.read_to_string(&mut response);
    if response.contains(IDENTITY_MARKER) {
        PortState::SmritiAlive
    } else {
        PortState::Foreign
    }
}

/// Pick the launch port: reuse an existing Smriti instance when found, claim
/// the first free port otherwise, refuse to share with foreign servers.
fn resolve_port(app: &AppHandle) -> Result<u16, String> {
    let mut foreign = Vec::new();
    for port in [PREFERRED_PORT].into_iter().chain(FALLBACK_PORTS) {
        match probe_port(port) {
            PortState::SmritiAlive => {
                log(app, &format!("smriti engine already running on :{port} — reusing it"));
                return Ok(port);
            }
            PortState::Free => return Ok(port),
            PortState::Foreign => foreign.push(port),
        }
    }
    Err(format!(
        "every candidate port ({PREFERRED_PORT}, {foreign:?}) is held by other programs"
    ))
}

fn spawn_sidecar(app: &AppHandle, exe: PathBuf, port: u16) -> bool {
    let mut command = Command::new(&exe);
    command
        .current_dir(exe.parent().expect("exe path has a parent"))
        .env("SMRITI_PORT", port.to_string());
    #[cfg(windows)]
    command.creation_flags(CREATE_NO_WINDOW);
    match command.spawn() {
        Ok(child) => {
            *app.state::<BackendChild>().0.lock().unwrap() = Some(child);
            log(app, &format!("spawned sidecar {} on port {port}", exe.display()));
            true
        }
        Err(err) => {
            log(app, &format!("failed to spawn sidecar {}: {err}", exe.display()));
            false
        }
    }
}

fn wait_until_healthy(port: u16, deadline: Instant) -> bool {
    while Instant::now() < deadline {
        if matches!(probe_port(port), PortState::SmritiAlive) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(400));
    }
    false
}

/// Bring the engine up (or find one already running) and report which port
/// the UI should talk to.
fn start_backend(app: &AppHandle) -> Result<u16, String> {
    let port = resolve_port(app)?;

    // Reused instance — nothing to spawn.
    if matches!(probe_port(port), PortState::SmritiAlive) {
        return Ok(port);
    }

    let exe = match app.path().resource_dir() {
        Ok(dir) => dir.join(BACKEND_EXE),
        Err(err) => return Err(format!("cannot locate resources: {err}")),
    };

    if !exe.exists() {
        // Dev layout: no bundled sidecar next to the sources. The developer
        // starts the engine themselves (`python run_backend.py`); the shell
        // just publishes the port and lets the UI probe handle the rest.
        log(
            app,
            &format!(
                "sidecar not found at {} — dev mode, expecting a manually started backend",
                exe.display()
            ),
        );
        return Ok(port);
    }

    spawn_sidecar(app, exe, port);
    if wait_until_healthy(port, Instant::now() + PRE_WINDOW_WAIT) {
        Ok(port)
    } else {
        log(
            app,
            &format!(
                "sidecar not healthy yet on :{port} after {}s — opening UI anyway",
                PRE_WINDOW_WAIT.as_secs()
            ),
        );
        Ok(port)
    }
}

fn kill_backend(state: State<'_, BackendChild>) {
    if let Some(mut child) = state.0.lock().unwrap().take() {
        let _ = child.kill();
        let _ = child.wait();
    }
}

#[tauri::command]
fn extension_path(app: AppHandle) -> Result<String, String> {
    let dir = app
        .path()
        .resource_dir()
        .map_err(|e| e.to_string())?
        .join(EXTENSION_DIR);
    if !dir.exists() {
        return Err(format!("extension folder not bundled at {}", dir.display()));
    }
    Ok(dir.to_string_lossy().into_owned())
}

#[tauri::command]
fn open_in_explorer(path: String) -> Result<(), String> {
    Command::new("explorer")
        .arg(&path)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Open a URL in the system browser. The webview blocks target=_blank
/// navigation, so links must go through here. Strictly http(s) only —
/// quotes and control chars are refused, never handed to a shell raw.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let http = url.starts_with("https://") || url.starts_with("http://");
    let clean = !url
        .chars()
        .any(|c| matches!(c, '"' | '\'' | '\n' | '\r' | '`' | '$' | ';' | '|' | '&'));
    if !http || !clean || url.len() > 2048 {
        return Err("refused to open URL".into());
    }
    #[cfg(windows)]
    {
        Command::new("cmd")
            .args(["/C", "start", "", &url])
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&url)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(&url)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn minimize_window(window: tauri::Window) {
    let _ = window.minimize();
}

#[tauri::command]
fn maximize_window(window: tauri::Window) {
    if let Ok(is_max) = window.is_maximized() {
        if is_max {
            let _ = window.unmaximize();
        } else {
            let _ = window.maximize();
        }
    }
}

#[tauri::command]
fn close_window(window: tauri::Window) {
    let _ = window.close();
}

#[tauri::command]
fn start_drag(window: tauri::Window) {
    let _ = window.start_dragging();
}

fn main() {
    tauri::Builder::default()
        .manage(BackendChild(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            extension_path,
            open_in_explorer,
            open_url,
            minimize_window,
            maximize_window,
            close_window,
            start_drag
        ])
        .setup(|app| {
            let _ = ensure_startup_permission(app.handle());

            // Resolve/spawn the engine BEFORE the window exists so the very
            // first page load already knows the right API base.
            let (port, failure) = match start_backend(app.handle()) {
                Ok(port) => (port, None),
                Err(err) => (PREFERRED_PORT, Some(err)),
            };
            if let Some(err) = &failure {
                log(app.handle(), &format!("ENGINE FAILED TO START: {err}"));
            }

            let init_script =
                format!("window.__SMRITI_API_BASE__ = 'http://127.0.0.1:{port}';");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Smriti")
                .inner_size(1240.0, 820.0)
                .min_inner_size(940.0, 620.0)
                .center()
                .decorations(false)
                .initialization_script(&init_script)
                .build()?;

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building smriti")
        .run(|app_handle, event| {
            if let RunEvent::Exit = event {
                kill_backend(app_handle.state::<BackendChild>());
            }
        });
}
