"""FAISS manager for chunk-level embeddings (RAG)."""
import faiss
import json
import os
import numpy as np
from pathlib import Path
from typing import List, Dict, Optional, Tuple

from smriti.paths import data_dir

BASE_DIR = data_dir()


class FAISSChunkManager:
    """Stores chunk-level embeddings for RAG retrieval.
    
    Each chunk gets its own embedding. Chunks are grouped by memory_id
    so retrieval can be scoped to specific memories or sources.
    """
    
    def __init__(self, dimension: int = 384):
        self.dimension = dimension
        self.index_path = str(BASE_DIR / "index_chunks.faiss")
        self.map_path = str(BASE_DIR / "chunks_map.json")
        self._provider = None
        self._load_provider()
        self.faiss_index: Optional[faiss.IndexFlatL2] = None
        self.chunk_map: Dict[str, int] = {}  # chunk_id → index position
        self.memory_map: Dict[int, str] = {}  # index position → chunk_id
        self._load()
    
    def _load_provider(self):
        """Lazy-load the embedding provider."""
        try:
            from smriti.embedding_provider import get_provider
            self._provider = get_provider()
            self.dimension = self._provider.dimension
        except Exception:
            self._provider = None
    
    def _load(self):
        if os.path.exists(self.index_path) and os.path.exists(self.map_path):
            self.faiss_index = faiss.read_index(self.index_path)
            with open(self.map_path, "r") as f:
                data = json.load(f)
                self.chunk_map = data.get("chunk_map", {})
                self.memory_map = {int(k): v for k, v in data.get("memory_map", {}).items()}
        else:
            self.faiss_index = faiss.IndexFlatL2(self.dimension)
            self.chunk_map = {}
            self.memory_map = {}
    
    def _save(self):
        faiss.write_index(self.faiss_index, self.index_path)
        with open(self.map_path, "w") as f:
            json.dump({
                "chunk_map": self.chunk_map,
                "memory_map": {str(k): v for k, v in self.memory_map.items()}
            }, f)

    def _embed_text(self, text: str) -> np.ndarray:
        if self._provider:
            vec = self._provider.embed(text)
            return np.array(vec, dtype=np.float32)
        h = hash(text)
        vec = [0.0] * self.dimension
        for i in range(min(self.dimension, 64)):
            vec[i] = ((h >> (i % 32)) & 1) * 2.0 - 1.0
        norm = (sum(v * v for v in vec) ** 0.5) or 1.0
        return np.array([v / norm for v in vec], dtype=np.float32)

    def _embed_batch(self, texts: List[str]) -> np.ndarray:
        if self._provider:
            batches = self._provider.embed_batch(texts)
            return np.array(batches, dtype=np.float32)
        h = sum(hash(t) for t in texts)
        return np.array([[((h >> (i % 32)) & 1) * 2.0 - 1.0 for i in range(self.dimension)] for _ in texts], dtype=np.float32)
    
    def add_chunks(self, memory_id: str, chunks: List[Dict]) -> int:
        """Add multiple chunks for a single memory.
        
        Args:
            memory_id: The memory these chunks belong to
            chunks: List of chunk dicts with 'text' key
            
        Returns:
            Number of chunks added
        """
        if not chunks:
            return 0
        
        chunk_ids = []
        texts = []
        
        for chunk in chunks:
            chunk_id = f"{memory_id}:chunk:{chunk['chunk_index']}"
            chunk_ids.append(chunk_id)
            texts.append(chunk["text"])
        
        embeddings = self._embed_batch(texts)
        embeddings = embeddings.astype(np.float32)
        
        start_idx = self.faiss_index.ntotal
        self.faiss_index.add(embeddings)
        
        for i, chunk_id in enumerate(chunk_ids):
            pos = start_idx + i
            self.chunk_map[chunk_id] = pos
            self.memory_map[pos] = chunk_id
        
        self._save()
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
            List of (chunk_id, score, chunk_data) tuples
        """
        if self.faiss_index.ntotal == 0:
            return []
        
        query_embedding = self._embed_text(query)
        query_embedding = query_embedding.astype(np.float32)
        
        # Search all chunks first
        search_k = min(top_k * 3, self.faiss_index.ntotal)
        scores, indices = self.faiss_index.search(query_embedding, search_k)
        
        # Filter by memory_ids or source if specified
        filtered = []
        for score, idx in zip(scores[0], indices[0]):
            if idx == -1:
                continue
            
            chunk_id = self.memory_map.get(idx)
            if not chunk_id:
                continue
            
            # Parse chunk_id: "memory_id:chunk:0"
            parts = chunk_id.split(":")
            if len(parts) < 3:
                continue
            
            chunk_memory_id = parts[0]
            chunk_index = parts[2]
            
            # Apply filters
            if memory_ids and chunk_memory_id not in memory_ids:
                continue
            if source:
                # Check source from database
                from smriti.database import Database
                db = Database()
                mem = db.get_memory(chunk_memory_id)
                if not mem or mem.get("source") != source:
                    continue
            
            # Get chunk data from chunk_map key
            full_chunk_id = f"{chunk_memory_id}:chunk:{chunk_index}"
            if full_chunk_id not in self.chunk_map:
                continue
            
            filtered.append((full_chunk_id, float(score), {
                "chunk_id": full_chunk_id,
                "memory_id": chunk_memory_id,
                "chunk_index": int(chunk_index)
            }))
            
            if len(filtered) >= top_k:
                break
        
        return filtered
    
    def remove_by_memory(self, memory_id: str) -> int:
        """Remove all chunks for a memory.
        
        Returns:
            Number of chunks removed
        """
        to_remove = []
        indices_to_remove = []
        
        for chunk_id, idx in self.chunk_map.items():
            if chunk_id.startswith(f"{memory_id}:chunk:"):
                to_remove.append(chunk_id)
                indices_to_remove.append(idx)
        
        if not to_remove:
            return 0
        
        self.faiss_index.remove_ids(np.array(indices_to_remove))
        
        for chunk_id in to_remove:
            del self.chunk_map[chunk_id]
        
        # Rebuild memory_map
        self.memory_map = {v: k for k, v in self.chunk_map.items()}
        
        self._save()
        return len(to_remove)
    
    def get_total(self) -> int:
        return self.faiss_index.ntotal
