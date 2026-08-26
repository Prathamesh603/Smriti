# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller spec for the Smriti sidecar.

Dual-mode binary (see run_backend.py):
  smriti-backend.exe          -> HTTP API on 127.0.0.1:$SMRITI_PORT (18473)
  smriti-backend.exe --mcp    -> stdio MCP server registered into AI agents

Build from backend/:
  python -m PyInstaller smriti-backend.spec --noconfirm --distpath build-dist
Output lands in build-dist/smriti-backend/ (onedir: fast startup, writable
data/ next to the exe — paths.py relies on that layout).

Deliberate exclusions: torch / sentence-transformers / faiss / chromadb are
hundreds of MB and only reachable behind SMRITI_SEMANTIC_SEARCH=1, which is
off by default (fast local full-text retrieval). The frozen sidecar ships
without them on purpose; dev mode retains semantic search.
"""
import sys

sys.path.append(SPECPATH)  # so collect_submodules can import the smriti package

from PyInstaller.utils.hooks import collect_submodules

hiddenimports = (
    collect_submodules("smriti")  # everything is imported lazily at runtime
    + collect_submodules("uvicorn")
    + [
        "uvicorn.logging",
        "uvicorn.loops",
        "uvicorn.loops.auto",
        "uvicorn.protocols",
        "uvicorn.protocols.http",
        "uvicorn.protocols.http.auto",
        "uvicorn.protocols.websockets",
        "uvicorn.protocols.websockets.auto",
        "uvicorn.lifespan",
        "uvicorn.lifespan.on",
    ]
)

semantics_excludes = [
    "torch",
    "torchvision",
    "torchaudio",
    "sentence_transformers",
    "transformers",
    "faiss",
    "chromadb",
    "onnxruntime",
]

a = Analysis(
    ["run_backend.py"],
    pathex=[SPECPATH],
    binaries=[],
    datas=[("config.json", ".")],  # paths.py expects config.json beside the exe
    hiddenimports=hiddenimports,
    hookspath=[],
    runtime_hooks=[],
    excludes=semantics_excludes,
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    exclude_binaries=True,
    name="smriti-backend",
    debug=False,
    strip=False,
    upx=False,
    # console stays ON: the --mcp mode speaks stdio. The desktop shell hides
    # the window itself (CREATE_NO_WINDOW) when spawning the HTTP mode.
    console=True,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="smriti-backend",
)
