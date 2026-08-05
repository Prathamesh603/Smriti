"""Standalone test to verify ChromaDB semantic search is working.

Run this script to check if ChromaDB has data and returns relevant results.
Does NOT require the MCP server to be running.

Usage:
    python scripts/test_chroma_search.py
    python scripts/test_chroma_search.py "query text here"
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from smriti.database import Database
from smriti.rag_store import RAGStore
from smriti.embeddings import embed_text


def test_chroma_db(query=None):
    print("=" * 70)
    print("ChromaDB Semantic Search Test")
    print("=" * 70)
    
    # 1. Check ChromaDB connection and data
    print("\n[1] Checking ChromaDB connection...")
    rag = RAGStore()
    count = rag.get_total()
    print(f"    ChromaDB path: {rag.collection_name}")
    print(f"    Total chunks indexed: {count}")
    
    if count == 0:
        print("\n    ERROR: ChromaDB is empty! Run backfill_rag.py first.")
        print("    Command: python scripts/backfill_rag.py")
        return False
    
    print(f"    Status: OK ({count} chunks)")
    
    # 2. List unique memory IDs in ChromaDB
    print("\n[2] Checking indexed memories...")
    all_ids = rag.collection.get(include=["metadatas"])
    memory_ids = set()
    sources = set()
    for meta in all_ids["metadatas"]:
        memory_ids.add(meta["memory_id"])
        sources.add(meta["source"])
    
    print(f"    Unique memories indexed: {len(memory_ids)}")
    print(f"    Sources: {', '.join(sorted(sources))}")
    
    # 3. Test semantic search
    print("\n[3] Testing semantic search...")
    
    if query is None:
        query = "hybrid search debugging fix"
    
    print(f"    Query: '{query}'")
    results = rag.search(query, top_k=5)
    
    if not results:
        print("    ERROR: No results returned!")
        return False
    
    print(f"    Results found: {len(results)}")
    print()
    print("    Top results:")
    print("    " + "-" * 66)
    
    for i, (chunk_id, distance, metadata) in enumerate(results[:5], 1):
        chunk_text = metadata.get("chunk_text", "")[:120]
        chunk_text = chunk_text.encode("ascii", "replace").decode("ascii")
        print(f"    {i}. Memory: {metadata['memory_id']} (source: {metadata['source']})")
        print(f"       Distance: {distance:.4f} (lower = more similar)")
        print(f"       Text: {chunk_text}...")
        print()
    
    # 4. Test with different queries
    print("[4] Testing with multiple queries...")
    test_queries = [
        "Python list comprehension",
        "TinyLlama Ayurveda fine-tuning",
        "MCP server tools",
    ]
    
    for test_q in test_queries:
        results = rag.search(test_q, top_k=3)
        if results:
            best_mem = results[0][2]["memory_id"]
            print(f"    '{test_q}' -> best match: {best_mem}")
        else:
            print(f"    '{test_q}' -> no results")
    
    # 5. Test filtering by source
    print("\n[5] Testing source filtering...")
    for src in list(sources)[:3]:
        results = rag.search("test", source=src, top_k=2)
        print(f"    Source '{src}': {len(results)} results")
    
    # 6. Test filtering by memory_id
    print("\n[6] Testing memory_id filtering...")
    sample_id = list(memory_ids)[0] if memory_ids else None
    if sample_id:
        results = rag.search("test", memory_ids=[sample_id], top_k=5)
        print(f"    Memory '{sample_id}': {len(results)} chunks found")
    
    print("\n" + "=" * 70)
    print("Test complete!")
    print("=" * 70)
    return True


if __name__ == "__main__":
    query = sys.argv[1] if len(sys.argv) > 1 else None
    test_chroma_db(query)
