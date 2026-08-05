# Smriti MCP setup

Install the backend dependencies in the Python environment that Claude Desktop
will use:

```powershell
cd "C:\Users\prath\OneDrive\Documenten\Default Project\smriti\backend"
python -m pip install -r requirements.txt
```

Add this entry to Claude Desktop's MCP configuration (use the absolute path to
the same Python interpreter if `python` is not on Claude Desktop's PATH):

```json
{
  "mcpServers": {
    "smriti": {
      "command": "python",
      "args": ["-m", "smriti.mcp_server"],
      "cwd": "C:\\Users\\prath\\OneDrive\\Documenten\\Default Project\\smriti\\backend"
    }
  }
}
```

Available tools:

- `memory_facets`: list all source and tag counts before retrieval.
- `memory_search`: fast keyword search, filtered by source/tags/time/range.
- `memory_list`: browse memories without a search term.
- `memory_get`: fetch raw captured data for one result ID.
- `memory_add`: save an agent-created note.
- `memory_stats`: count memories by source.

Time filters are `today`, `yesterday`, `last_7_days`, `last_30_days`,
`this_week`, `last_week`, `this_month`, and `last_month`. `start_time` and
`end_time` also accept ISO-8601 timestamps for exact ranges.

Smriti defaults to fast local full-text retrieval. To opt into semantic FAISS
search and indexing, set `SMRITI_SEMANTIC_SEARCH=1` in the MCP client's
environment after the embedding model has been installed locally.
