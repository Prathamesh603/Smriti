"""Smriti sidecar entry point.

Dual mode:
  smriti-backend.exe          → HTTP API server on 127.0.0.1:8000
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
    port = int(os.getenv("SMRITI_PORT", "8000"))
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")


if __name__ == "__main__":
    main()
