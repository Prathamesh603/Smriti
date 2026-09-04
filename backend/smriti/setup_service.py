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
     "path": APPDATA / "Claude" / "claude_desktop_config.json",
     "alt_path": HOME / "AppData" / "Local" / "Packages" / "Claude_pzs8sxrjxfjjc" / "LocalCache" / "Roaming" / "Claude" / "claude_desktop_config.json"},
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
        alt_path: Path = agent.get("alt_path")
        installed = path.exists() or (alt_path and alt_path.exists()) or path.parent.exists()
        configured = False
        check_path = alt_path if (alt_path and alt_path.exists()) else path
        if check_path.exists():
            try:
                configured = "smriti" in (_load_config(check_path).get(agent["key"]) or {})
            except Exception:
                configured = False
        result.append({
            "id": agent["id"],
            "name": agent["name"],
            "config_path": str(check_path),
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
        alt_path: Path = agent.get("alt_path")
        write_path = alt_path if (alt_path and alt_path.exists()) else path
        try:
            write_path.parent.mkdir(parents=True, exist_ok=True)
            data = _load_config(write_path)
            servers = data.get(agent["key"])
            if not isinstance(servers, dict):
                servers = {}
            already = "smriti" in servers
            if not already and write_path.exists():
                stamp = datetime.now().strftime("%Y%m%d")
                backup = write_path.with_suffix(write_path.suffix + f".smriti-backup-{stamp}")
                if not backup.exists():
                    shutil.copy2(write_path, backup)
            servers["smriti"] = entry
            data[agent["key"]] = servers
            write_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
            results.append({"id": agent["id"], "name": agent["name"],
                            "ok": True, "already": already, "path": str(write_path)})
        except Exception as exc:
            results.append({"id": agent["id"], "name": agent["name"],
                            "ok": False, "error": str(exc), "path": str(path)})
    return results


# ── Setup completion tracking ──────────────────────────────────────────────

_SETUP_STATE_FILE = Path.home() / ".smriti_setup_state.json"

_STEP_DEFINITIONS = [
    {"id": "api_key", "label": "API Key", "description": "Connect your free LLM key for summaries and entity extraction"},
    {"id": "agents", "label": "AI Agents", "description": "Give your AI agents access to your memory graph via MCP"},
    {"id": "extension", "label": "Browser Extension", "description": "Install the browser extension to capture pages, bookmarks and posts"},
    {"id": "embedding", "label": "Embedding Provider", "description": "Set up semantic search for smarter memory retrieval"},
]


def _load_setup_state() -> Dict[str, Any]:
    if _SETUP_STATE_FILE.exists():
        try:
            return json.loads(_SETUP_STATE_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {}


def _save_setup_state(state: Dict[str, Any]) -> None:
    _SETUP_STATE_FILE.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")


def complete_setup_step(step_id: str) -> Dict[str, Any]:
    """Mark a setup step as completed."""
    valid_ids = {s["id"] for s in _STEP_DEFINITIONS}
    if step_id not in valid_ids:
        raise ValueError(f"Unknown step: {step_id}")
    state = _load_setup_state()
    state[step_id] = {
        "completed": True,
        "completed_at": datetime.now().isoformat(),
    }
    _save_setup_state(state)
    return {"ok": True, "step": step_id}


def dismiss_setup_step(step_id: str) -> Dict[str, Any]:
    """Mark a setup step as dismissed (remind later)."""
    valid_ids = {s["id"] for s in _STEP_DEFINITIONS}
    if step_id not in valid_ids:
        raise ValueError(f"Unknown step: {step_id}")
    state = _load_setup_state()
    state[step_id] = {
        "completed": False,
        "dismissed": True,
        "dismissed_at": datetime.now().isoformat(),
    }
    _save_setup_state(state)
    return {"ok": True, "step": step_id}


def get_setup_status() -> Dict[str, Any]:
    """Return setup completion status for all steps, including pending reminders."""
    state = _load_setup_state()
    has_api_key = bool(os.getenv("GROQ_API_KEY"))
    has_embedding = False
    try:
        from smriti.embedding_provider import _load_provider_config
        emb_config = _load_provider_config()
        provider = (emb_config.get("embedding", {}).get("provider") or "none").lower()
        # Portable: any explicit provider counts (gemini included when a key
        # is configured — _get_provider_name() already coerces keyless
        # gemini to "none"). Never tie setup completion to a hardcoded host.
        has_embedding = provider not in ("none", "skip", "")
    except Exception:
        pass

    configured_agents = sum(1 for a in AGENTS if a["path"].exists())
    configured_agent_count = sum(
        1 for a in AGENTS
        if a["path"].exists() and "smriti" in (_load_config(a["path"]).get(a["key"]) or {})
    )

    steps = []
    for step_def in _STEP_DEFINITIONS:
        sid = step_def["id"]
        step_state = state.get(sid, {})
        completed = step_state.get("completed", False)

        # Auto-determine actual status if not explicitly set by user
        if not completed:
            if sid == "api_key" and has_api_key:
                completed = True
            elif sid == "embedding" and has_embedding:
                completed = True
            elif sid == "agents" and configured_agent_count > 0:
                completed = True

        steps.append({
            "id": sid,
            **step_def,
            "completed": completed,
            "dismissed": step_state.get("dismissed", False),
            "dismissed_at": step_state.get("dismissed_at"),
            "completed_at": step_state.get("completed_at"),
        })

    completed_count = sum(1 for s in steps if s["completed"])
    total = len(steps)

    return {
        "app": "smriti",
        "steps": steps,
        "completed_count": completed_count,
        "total": total,
        "is_complete": completed_count == total,
        "progress": completed_count / total if total > 0 else 0,
        "has_api_key": has_api_key,
        "has_embedding": has_embedding,
        "configured_agents": configured_agent_count,
        "agents_detected": configured_agents,
    }
