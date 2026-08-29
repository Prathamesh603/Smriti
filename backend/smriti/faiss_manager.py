import faiss
import json
import os
import numpy as np
from pathlib import Path
from typing import List, Dict, Optional, Tuple

from smriti.paths import data_dir

BASE_DIR = data_dir()


class FAISSManager:
    def __init__(self, dimension: int = 384):
        self.dimension = dimension
        self.index_path = str(BASE_DIR / "index.faiss")
        self.map_path = str(BASE_DIR / "vectors.json")
        self._embedding_fn = None
        self._load_embedding_fn()
        self.vector_map: Dict[str, int] = {}
        self._load()

    def _load_embedding_fn(self):
        """Lazy-load the embedding function from the configured provider."""
        try:
            from smriti.embedding_provider import get_provider
            self._provider = get_provider()
            self.dimension = self._provider.dimension
        except Exception:
            # Fallback: use a simple hash-based embedding if provider unavailable
            self._provider = None

    def _load(self):
        if os.path.exists(self.index_path) and os.path.exists(self.map_path):
            self.faiss_index = faiss.read_index(self.index_path)
            with open(self.map_path, "r") as f:
                self.vector_map = json.load(f)
        else:
            self.faiss_index = faiss.IndexFlatL2(self.dimension)
            self.vector_map = {}

    def _save(self):
        faiss.write_index(self.faiss_index, self.index_path)
        with open(self.map_path, "w") as f:
            json.dump(self.vector_map, f)

    def _embed_text(self, text: str) -> np.ndarray:
        """Embed text using the configured provider, or fallback to hash."""
        if self._provider:
            vec = self._provider.embed(text)
            return np.array(vec, dtype=np.float32)
        # Fallback: simple hash-based embedding (not semantic, but keeps FAISS working)
        h = hash(text)
        vec = [0.0] * self.dimension
        for i in range(min(self.dimension, 64)):
            vec[i] = ((h >> (i % 32)) & 1) * 2.0 - 1.0
        norm = (sum(v * v for v in vec) ** 0.5) or 1.0
        return np.array([v / norm for v in vec], dtype=np.float32)

    def add_embedding(self, memory_id: str, text: str) -> int:
        embedding = self._embed_text(text)
        embedding = embedding.astype(np.float32)
        
        index = self.faiss_index.ntotal
        self.faiss_index.add(embedding)
        self.vector_map[memory_id] = index
        self._save()
        return index

    def search(self, query: str, top_k: int = 20) -> List[Tuple[str, float]]:
        query_embedding = self._embed_text(query)
        query_embedding = query_embedding.astype(np.float32)
        
        scores, indices = self.faiss_index.search(query_embedding, min(top_k, self.faiss_index.ntotal))
        
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx == -1:
                continue
            memory_id = list(self.vector_map.keys())[idx]
            results.append((memory_id, float(score)))
        
        return results

    def remove(self, memory_id: str) -> bool:
        if memory_id not in self.vector_map:
            return False
        
        idx = self.vector_map[memory_id]
        
        self.faiss_index.remove_ids(np.array([idx]))
        
        rev_map = {v: k for k, v in self.vector_map.items()}
        del self.vector_map[memory_id]
        
        for old_idx, new_id in list(rev_map.items()):
            if old_idx > idx:
                self.vector_map[new_id] = old_idx - 1
        
        self._save()
        return True

    def get_total(self) -> int:
        return self.faiss_index.ntotal
