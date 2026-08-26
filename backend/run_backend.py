"""Smriti sidecar entry point.

Dual mode:
  smriti-backend.exe          → HTTP API server on 127.0.0.1:18473
  smriti-backend.exe --mcp    → stdio MCP server for AI agents
"""
import sys


def main() -> None:
    if "--mcp" in sys.argv:
        from smriti.mcp_server import mcp
        mcp.run(transport="stdio")
        return

    import os
    import uvicorn
    from smriti.main import app
    # 18473: deliberately uncommon so it never collides with dev servers,
    # tutorials or other apps on a user's machine. Keep in sync with
    # frontend/src/api.ts and frontend/src-tauri/src/main.rs.
    port = int(os.getenv("SMRITI_PORT", "18473"))
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")


if __name__ == "__main__":
    main()
