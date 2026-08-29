"""Smriti MCP Server - Type 1 Tools (Summary/Metadata)"""
from mcp.server import Server
from mcp.types import Tool, TextContent
from smriti.database import Database
import json

db = Database()


def register_type1_tools(server: Server):
    @server.tool("list_memories")
    def list_memories(
        source: str = "all",
        time_filter: str = "all",
        tags: str = "",
        limit: int = 20
    ):
        """List memories with time/source/tag filters. Returns summaries only.
        
        Args:
            source: "all" | "chatgpt" | "claude" | "gemini" | "x" | "email" | "vscode" | "web" | "documents"
            time_filter: "all" | "today" | "this_week" | "this_month"
            tags: comma-separated tags to filter by
            limit: max results to return
        """
        tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else None
        memories = db.list_memories(source, time_filter, tag_list, limit)
        
        results = []
        for m in memories:
            results.append({
                "id": m["id"],
                "source": m["source"],
                "type": m.get("type"),
                "title": m.get("title", ""),
                "summary": m.get("summary", ""),
                "tags": m.get("tags", []),
                "timestamp": m.get("timestamp", ""),
                "importance": m.get("importance", 0.5)
            })
        
        return [TextContent(type="text", text=json.dumps(results, indent=2))]

    @server.tool("search_memories")
    def search_memories(
        query: str,
        source: str = "all",
        time_filter: str = "all",
        top_k: int = 20
    ):
        """Hybrid search across all memories. Combines keyword + semantic search.
        
        Args:
            query: search query text
            source: filter by source (optional)
            time_filter: filter by time (optional)
            top_k: max results
        """
        # Lazy-load FAISS/hybrid search — best-effort, falls back to keyword
        try:
            from smriti.faiss_manager import FAISSManager
            from smriti.hybrid_search import HybridSearch
            faiss = FAISSManager()
            hybrid = HybridSearch(db, faiss)
            results = hybrid.search(query, source, time_filter, top_k)
        except Exception:
            results = db.search_memories(query, source, time_filter, top_k)
        
        output = []
        for m in results:
            output.append({
                "id": m["id"],
                "source": m["source"],
                "title": m.get("title", ""),
                "summary": m.get("summary", ""),
                "tags": m.get("tags", []),
                "timestamp": m.get("timestamp", "")
            })
        
        return [TextContent(type="text", text=json.dumps(output, indent=2))]

    @server.tool("get_stats")
    def get_stats(
        source: str = "all",
        time_range: str = "all"
    ):
        """Get memory statistics by source and time range."""
        stats = db.get_stats(source, time_range)
        return [TextContent(type="text", text=json.dumps(stats, indent=2))]

    @server.tool("list_chatgpt_conversations")
    def list_chatgpt_conversations(
        time_filter: str = "all",
        limit: int = 20
    ):
        """List ChatGPT conversations with time filter."""
        memories = db.list_memories("chatgpt", time_filter, None, limit)
        results = [{
            "id": m["id"],
            "title": m.get("title", ""),
            "summary": m.get("summary", ""),
            "tags": m.get("tags", []),
            "timestamp": m.get("timestamp", ""),
            "metadata": m.get("metadata", {})
        } for m in memories]
        return [TextContent(type="text", text=json.dumps(results, indent=2))]

    @server.tool("list_claude_conversations")
    def list_claude_conversations(
        time_filter: str = "all",
        limit: int = 20
    ):
        """List Claude conversations with time filter."""
        memories = db.list_memories("claude", time_filter, None, limit)
        results = [{
            "id": m["id"],
            "title": m.get("title", ""),
            "summary": m.get("summary", ""),
            "tags": m.get("tags", []),
            "timestamp": m.get("timestamp", ""),
            "metadata": m.get("metadata", {})
        } for m in memories]
        return [TextContent(type="text", text=json.dumps(results, indent=2))]

    @server.tool("list_gemini_conversations")
    def list_gemini_conversations(
        time_filter: str = "all",
        limit: int = 20
    ):
        """List Gemini conversations with time filter."""
        memories = db.list_memories("gemini", time_filter, None, limit)
        results = [{
            "id": m["id"],
            "title": m.get("title", ""),
            "summary": m.get("summary", ""),
            "tags": m.get("tags", []),
            "timestamp": m.get("timestamp", ""),
            "metadata": m.get("metadata", {})
        } for m in memories]
        return [TextContent(type="text", text=json.dumps(results, indent=2))]
