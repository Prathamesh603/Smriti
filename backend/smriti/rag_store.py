"""ChromaDB-based chunk storage for RAG retrieval.

Replaces the custom FAISS manager with ChromaDB which handles:
- Vector storage and indexing
- Metadata filtering (memory_id, source)
- Similarity search
- Persistence

Embeddings are computed locally using smriti.embeddings (SentenceTransformer)
and passed directly to ChromaDB so it never downloads its own model.
"""
import json
import os
from pathlib import Path
from typing import List, Dict, Optional, Tuple

BASE_DIR = Path(__file__).parent.parent.parent / "data"
CHROMA_PATH = str(BASE_DIR / "chroma_rag")

# Pre-load embedding model at import time so it's ready for first tool call
from smriti.embeddings import get_model
get_model()  # loads model once, cached globally


class RAGStore:
    """Stores chunk-level embeddings in ChromaDB for RAG retrieval.
    
    Each chunk is a document with metadata (memory_id, source, chunk_index).
    ChromaDB handles the vector index, filtering, and search.
    Embeddings are computed by our local SentenceTransformer model.
    """
    
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        # Only initialize if collection attribute doesn't exist yet
        if hasattr(self, "collection"):
            return

        import chromadb
        from chromadb.config import Settings

        self.dimension = 384
        self.collection_name = "smriti_chunks"
        
        # Ensure ChromaDB data directory exists
        os.makedirs(CHROMA_PATH, exist_ok=True)
        
        self.client = chromadb.PersistentClient(path=CHROMA_PATH)
        # Use embedding_function=None so ChromaDB stores raw embeddings we provide
        self.collection = self.client.get_or_create_collection(
            name=self.collection_name,
            metadata={
                "hnsw:space": "cosine",
            }
        )
    
    def _embed(self, texts: List[str]) -> List[List[float]]:
        """Embed a list of texts using the local smriti embeddings module."""
        from smriti.embeddings import embed_batch
        return embed_batch(texts)

    def add_chunks(self, memory_id: str, source: str, chunks: List[Dict]) -> int:
        """Add multiple chunks for a single memory.
        
        Args:
            memory_id: The memory these chunks belong to
            source: The source of the memory (chatgpt, claude, etc.)
            chunks: List of chunk dicts with 'text' key
            
        Returns:
            Number of chunks added
        """
        if not chunks:
            return 0
        
        ids = []
        texts = []
        metadatas = []
        
        for chunk in chunks:
            chunk_id = f"{memory_id}:chunk:{chunk['chunk_index']}"
            ids.append(chunk_id)
            texts.append(chunk["text"])
            metadatas.append({
                "memory_id": memory_id,
                "source": source,
                "chunk_index": chunk["chunk_index"],
                "start_pos": chunk.get("start_pos", 0),
                "end_pos": chunk.get("end_pos", 0),
            })
        
        # Compute embeddings locally — no network calls
        embeddings = self._embed(texts)
        
        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=texts,   # store original text so we can retrieve it directly
            metadatas=metadatas,
        )
        
        return len(chunks)
    
    def search(
        self,
        query: str,
        top_k: int = 10,
        memory_ids: Optional[List[str]] = None,
        source: Optional[str] = None,
    ) -> List[Tuple[str, float, Dict]]:
        """Search chunks by query.
        
        Args:
            query: Search query
            top_k: Number of results
            memory_ids: Optional filter to specific memory IDs
            source: Optional filter to specific source
            
        Returns:
            List of (chunk_id, distance, metadata) tuples where metadata
            includes a 'chunk_text' key with the actual stored chunk text.
        """
        if self.collection.count() == 0:
            return []
        
        # Build where filter
        where = {}
        if memory_ids and memory_ids != [""]:
            where["memory_id"] = {"$in": memory_ids}
        if source and source != "all":
            where["source"] = source
        
        # Embed query locally
        query_embedding = self._embed([query])[0]
        
        # ChromaDB returns distance (cosine), lower = more similar
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k * 3, self.collection.count()),
            where=where if where else None,
            include=["documents", "metadatas", "distances"],
        )
        
        output = []
        for i in range(len(results["ids"][0])):
            chunk_id = results["ids"][0][i]
            distance = results["distances"][0][i]
            metadata = results["metadatas"][0][i]
            # Attach the stored chunk text directly so callers don't need to re-chunk
            metadata = dict(metadata)
            metadata["chunk_text"] = results["documents"][0][i]
            
            output.append((chunk_id, distance, metadata))
        
        return output
    
    def remove_by_memory(self, memory_id: str) -> int:
        """Remove all chunks for a memory.
        
        Returns:
            Number of chunks removed
        """
        results = self.collection.get(
            where={"memory_id": memory_id},
            include=["metadatas"]
        )
        
        if not results or not results["ids"]:
            return 0
        
        self.collection.delete(where={"memory_id": memory_id})
        return len(results["ids"])
    
    def get_total(self) -> int:
        return self.collection.count()
