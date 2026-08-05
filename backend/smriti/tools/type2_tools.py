"""Smriti MCP Server - Type 2 Tools (Raw Data)"""
from mcp.server import Server
from mcp.types import Tool, TextContent
from smriti.database import Database
import json

db = Database()


def register_type2_tools(server: Server):
    @server.tool("get_raw_data")
    def get_raw_data(
        id: str,
        source: str = ""
    ):
        """Get full raw data for a specific memory. Use after Type 1 tools to fetch details.
        
        Args:
            id: memory ID from Type 1 results
            source: source type (optional, for validation)
        """
        memory = db.get_memory(id)
        if not memory:
            return [TextContent(type="text", text=json.dumps({"error": "Memory not found"}))]
        
        if source and memory["source"] != source:
            return [TextContent(type="text", text=json.dumps({
                "error": f"Source mismatch. Expected {source}, got {memory['source']}"
            })]
        
        result = {
            "id": memory["id"],
            "source": memory["source"],
            "type": memory.get("type"),
            "title": memory.get("title", ""),
            "summary": memory.get("summary", ""),
            "metadata": memory.get("metadata", {}),
            "raw_data": memory.get("raw_data", {}),
            "tags": memory.get("tags", []),
            "timestamp": memory.get("timestamp", ""),
            "importance": memory.get("importance", 0.5)
        }
        
        return [TextContent(type="text", text=json.dumps(result, indent=2))]

    @server.tool("add_manual_memory")
    def add_manual_memory(
        title: str,
        content: str,
        tags: str = "",
        source: str = "manual",
        memory_type: str = "manual"
    ):
        """Manually add a memory entry.
        
        Args:
            title: memory title
            content: memory content
            tags: comma-separated tags
            source: source type (default: manual)
            memory_type: type of memory (default: manual)
        """
        import uuid
        from datetime import datetime
        
        tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []
        memory_id = f"{source}-{str(uuid.uuid4())[:8]}"
        
        memory = {
            "id": memory_id,
            "source": source,
            "type": memory_type,
            "title": title,
            "summary": content[:500],
            "metadata": {"manual": True},
            "raw_data": {"content": content},
            "tags": tag_list,
            "timestamp": datetime.utcnow().isoformat(),
            "word_count": len(content),
            "importance": 0.5
        }
        
        db.insert_memory(memory)
        
        return [TextContent(type="text", text=json.dumps({
            "id": memory_id,
            "status": "stored"
        }, indent=2))]

    @server.tool("delete_memory")
    def delete_memory(
        id: str
    ):
        """Delete a memory entry.
        
        Args:
            id: memory ID to delete
        """
        deleted = db.delete_memory(id)
        return [TextContent(type="text", text=json.dumps({
            "status": "deleted" if deleted else "not found"
        }, indent=2))]
