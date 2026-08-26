"""First-run product setup.

Detects which AI agents (Claude Desktop, Cursor, VS Code, ...) are installed
on this machine and merges a `smriti` MCP server entry into their config
files — with a timestamped backup before the first write, and JSONC
(comment-tolerant) parsing for editors that allow comments.
"""
import json
import os
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

from smriti.paths import backend_dir, is_frozen

HOME = Path.home()
APPDATA = Path(os.getenv("APPDATA", HOME / "AppData" / "Roaming"))


def _find_python() -> str:
    for cand in ("python", "py", "python3"):
        found = shutil.which(cand)
        if found:
            return found
    return "python"


def mcp_entry() -> Dict[str, Any]:
    """The `smriti` MCP server entry handed to agent configs.

    Frozen (installed app): the sidecar binary itself, dual-mode via --mcp —
    no Python required on the user's machine.
    Dev: the system Python with the repo on PYTHONPATH.
    """
    if is_frozen():
        return {"command": str(Path(sys.executable).resolve()), "args": ["--mcp"]}
    return {
        "command": _find_python(),
        "args": ["-m", "smriti.mcp_server"],
        "env": {"PYTHONPATH": str(backend_dir().resolve())},
    }


AGENTS: List[Dict[str, Any]] = [
    {"id": "claude-desktop", "name": "Claude Desktop", "key": "mcpServers",
     "path": APPDATA / "Claude" / "claude_desktop_config.json"},
    {"id": "claude-code", "name": "Claude Code", "key": "mcpServers",
     "path": HOME / ".claude.json"},
    {"id": "cursor", "name": "Cursor", "key": "mcpServers",
     "path": HOME / ".cursor" / "mcp.json"},
    {"id": "vscode", "name": "VS Code (Copilot MCP)", "key": "servers",
     "path": APPDATA / "Code" / "User" / "mcp.json"},
    {"id": "cline", "name": "Cline (VS Code)", "key": "mcpServers",
     "path": APPDATA / "Code" / "User" / "globalStorage" / "saoudrizwan.claude-dev"
             / "settings" / "cline_mcp_settings.json"},
    {"id": "windsurf", "name": "Windsurf", "key": "mcpServers",
     "path": HOME / ".codeium" / "windsurf" / "mcp_config.json"},
    {"id": "gemini-cli", "name": "Gemini CLI", "key": "mcpServers",
     "path": HOME / ".gemini" / "settings.json"},
]


def _strip_jsonc(text: str) -> str:
    """Remove // and /* */ comments for JSONC files. A `//` preceded by a
    colon (http://…) is left alone so URLs inside strings survive."""
    text = re.sub(r"(?<!:)//[^\n]*", "", text)
    return re.sub(r"/\*.*?\*/", "", text, flags=re.S)


def _load_config(path: Path) -> Dict[str, Any]:
    if not path.exists():
        return {}
    text = path.read_text(encoding="utf-8")
    if not text.strip():
        return {}
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return json.loads(_strip_jsonc(text))


def list_agents() -> List[Dict[str, Any]]:
    entry = mcp_entry()
    result = []
    for agent in AGENTS:
        path: Path = agent["path"]
        installed = path.exists() or path.parent.exists()
        configured = False
        if path.exists():
            try:
                configured = "smriti" in (_load_config(path).get(agent["key"]) or {})
            except Exception:
                configured = False
        result.append({
            "id": agent["id"],
            "name": agent["name"],
            "config_path": str(path),
            "installed": installed,
            "configured": configured,
            "entry": entry if installed else None,
        })
    return result


def configure_agents(ids: List[str]) -> List[Dict[str, Any]]:
    """Merge the smriti entry into each requested agent's config.

    Backs up the original file (once per day) before the first write so the
    user can always roll back by hand.
    """
    entry = mcp_entry()
    results = []
    for agent in AGENTS:
        if agent["id"] not in ids:
            continue
        path: Path = agent["path"]
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            data = _load_config(path)
            servers = data.get(agent["key"])
            if not isinstance(servers, dict):
                servers = {}
            already = "smriti" in servers
            if not already and path.exists():
                stamp = datetime.now().strftime("%Y%m%d")
                backup = path.with_suffix(path.suffix + f".smriti-backup-{stamp}")
                if not backup.exists():
                    shutil.copy2(path, backup)
            servers["smriti"] = entry
            data[agent["key"]] = servers
            path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
            results.append({"id": agent["id"], "name": agent["name"],
                            "ok": True, "already": already, "path": str(path)})
        except Exception as exc:
            results.append({"id": agent["id"], "name": agent["name"],
                            "ok": False, "error": str(exc), "path": str(path)})
    return results


def status() -> Dict[str, Any]:
    return {
        # Identity marker: the desktop shell probes this endpoint to confirm
        # that whatever answers on our port is actually Smriti before reusing
        # it — never adopt a foreign server that happens to squat the port.
        "app": "smriti",
        "has_api_key": bool(os.getenv("GROQ_API_KEY")),
        "mode": "desktop" if is_frozen() else "dev",
        "backend_dir": str(backend_dir().resolve()),
        "agents_detected": sum(1 for a in AGENTS
                               if a["path"].exists() or a["path"].parent.exists()),
    }
