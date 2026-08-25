"""Frozen-aware path resolution.

In dev, everything hangs off the repository layout (backend/, repo/data/).
Inside the PyInstaller sidecar, __file__ points into a temp extraction
directory — so config, .env and the SQLite database must resolve from the
executable's own folder instead. NSIS installs per-user into
%LOCALAPPDATA%/Programs/Smriti, which is writable by design.
"""
import sys
from pathlib import Path


def is_frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def backend_dir() -> Path:
    """Directory holding the smriti package, config.json and .env."""
    if is_frozen():
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent.parent


def data_dir() -> Path:
    """Directory holding memory.db and the chroma store."""
    if is_frozen():
        return backend_dir() / "data"
    return backend_dir().parent / "data"
