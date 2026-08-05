"""Backfill existing memories into ChromaDB for semantic search.

Run once to index all memories that don't yet have chunks in ChromaDB.
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from smriti.database import Database
from smriti.rag_store import RAGStore
from smriti.chunker import chunk_text


def backfill():
    db = Database()
    rag = RAGStore()
    
    all_memories = db.list_memories(limit=10000)
    print(f"Found {len(all_memories)} memories")
    
    indexed = 0
    skipped = 0
    
    for mem in all_memories:
        raw_content = mem.get("raw_data", {}).get("content", "")
        if not raw_content:
            raw_content = mem.get("summary", "")
        
        if not raw_content:
            skipped += 1
            continue
        
        # Check if already indexed in ChromaDB
        existing = rag.collection.get(
            where={"memory_id": mem["id"]},
            include=["metadatas"]
        )
        if existing and existing["ids"]:
            skipped += 1
            continue
        
        # Chunk and index
        chunks = chunk_text(raw_content, chunk_size=800, chunk_overlap=200)
        rag.add_chunks(mem["id"], mem["source"], chunks)
        indexed += 1
    
    print(f"Indexed: {indexed}")
    print(f"Skipped (already indexed or empty): {skipped}")
    print(f"Total chunks in ChromaDB: {rag.get_total()}")


if __name__ == "__main__":
    backfill()
