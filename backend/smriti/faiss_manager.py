"""Memory-level FAISS index (legacy semantic path, kept for backward compat).

Primary semantic retrieval is ChromaDB chunk search via RAGStore. This index
remains as a lightweight memory-level fallback and for installs predating
Chroma. Robustness fixes for desktop use:

- 2-D reshape on every add/search (FAISS requires (n, d))
- empty-index guard (k=0 search raised "not enough values to unpack")
- IndexIDMap2 wrapper so remove_ids() actually works
- explicit int64 ids persisted in vectors.json (no ordinal reverse-lookup)
- dimension-change detection on provider switch (backup + rebuild, no crash)
- stable hashlib fallback instead of process-seeded hash()
"""
import hashlib
import json
import os
import sys
from pathlib import Path
from typing import List, Dict, Tuple

from smriti.paths import data_dir


def _base_dir() -> Path:
    d = data_dir()
    d.mkdir(parents=True, exist_ok=True)
    return d


def _new_index(dimension: int):
    import faiss
    try:
        return faiss.IndexIDMap2(faiss.IndexFlatL2(dimension))
    except Exception:
        # Old faiss builds without IDMap support — plain index still works
        # for add/search, remove() below falls back to rebuild.
        return faiss.IndexFlatL2(dimension)


def _is_idmap(index) -> bool:
    try:
        import faiss
        idmap_types = tuple(
            t for t in (getattr(faiss, "IndexIDMap2", None), getattr(faiss, "IndexIDMap", None))
            if t is not None
        )
        return bool(idmap_types) and isinstance(index, idmap_types)
    except Exception:
        return False


class FAISSManager:
    def __init__(self, dimension: int = 384):
        base = _base_dir()
        self.index_path = str(base / "index.faiss")
        self.map_path = str(base / "vectors.json")
        self._embedding_fn = None
        self._provider = None
        self._load_embedding_fn()
        if not isinstance(self.dimension, int) or self.dimension <= 0:
            self.dimension = dimension
        # int64 id -> memory_id ; memory_id -> int64 id
        self.id_to_memory: Dict[int, str] = {}
        self.vector_map: Dict[str, int] = {}
        self._next_id: int = 1
        self._load()

    def _load_embedding_fn(self):
        """Lazy-load the embedding function from the configured provider."""
        try:
            from smriti.embedding_provider import get_provider
            self._provider = get_provider()
            dim = int(getattr(self._provider, "dimension", 0) or 0)
            if dim > 0:
                self.dimension = dim
            else:
                self._provider = None
        except Exception:
            self._provider = None

    # -- persistence ----------------------------------------------------
    def _load(self):
        import faiss
        if os.path.exists(self.index_path) and os.path.exists(self.map_path):
            try:
                stored = json.load(open(self.map_path, "r", encoding="utf-8"))
            except Exception:
                stored = {}
            if isinstance(stored, dict) and "map" in stored:
                self.vector_map = {str(k): int(v) for k, v in stored.get("map", {}).items()}
                self._next_id = int(stored.get("next_id", 0) or 0) or (max(self.vector_map.values(), default=0) + 1)
                stored_dim = int(stored.get("dim", 0) or 0)
            else:
                # Legacy format: {memory_id: ordinal 0..n-1} with plain index.
                legacy = stored if isinstance(stored, dict) else {}
                self._migrate_legacy(legacy)
                return
            try:
                self.faiss_index = faiss.read_index(self.index_path)
            except Exception as exc:
                print(f"[smriti] faiss index unreadable, rebuilding: {exc}", file=sys.stderr)
                self.faiss_index = _new_index(self.dimension)
                self._save()
                return
            if stored_dim and stored_dim != self.dimension:
                print(
                    f"[smriti] embedding dim changed {stored_dim}->{self.dimension}; "
                    f"archiving stale faiss index (needs re-embed).",
                    file=sys.stderr,
                )
                self._archive_stale()
                self.faiss_index = _new_index(self.dimension)
                self.vector_map = {}
                self._next_id = 1
                self._save()
                return
            if not _is_idmap(self.faiss_index):
                self._wrap_legacy_index()
                return
            self.id_to_memory = {v: k for k, v in self.vector_map.items()}
            if self._next_id <= 0:
                self._next_id = (max(self.vector_map.values(), default=0) + 1) or 1
        else:
            import faiss  # noqa: F401 — validates faiss import early
            self.faiss_index = _new_index(self.dimension)
            self.vector_map = {}
            self.id_to_memory = {}
            self._next_id = 1

    def _migrate_legacy(self, legacy: Dict[str, int]):
        """Convert pre-IDMap installs (ordinal map + plain index) forward."""
        import faiss
        try:
            old_index = faiss.read_index(self.index_path) if os.path.exists(self.index_path) else None
        except Exception:
            old_index = None
        self.faiss_index = _new_index(self.dimension)
        self.vector_map = {}
        self.id_to_memory = {}
        self._next_id = 1
        migrated = 0
        if old_index is not None and legacy:
            try:
                dim = getattr(old_index, "d", self.dimension)
                if dim == self.dimension:
                    order = sorted(legacy.items(), key=lambda kv: kv[1])
                    for mem_id, _ordinal in order:
                        try:
                            vec = old_index.reconstruct(int(_ordinal))
                        except Exception:
                            continue
                        import numpy as np
                        arr = np.asarray(vec, dtype="float32").reshape(1, -1)
                        nid = self._next_id
                        self._next_id += 1
                        try:
                            if _is_idmap(self.faiss_index):
                                import numpy as _np
                                self.faiss_index.add_with_ids(arr, _np.array([nid], dtype="int64"))
                            else:
                                self.faiss_index.add(arr)
                                nid = int(self.faiss_index.ntotal)
                        except Exception:
                            continue
                        self.vector_map[str(mem_id)] = nid
                        self.id_to_memory[nid] = str(mem_id)
                        migrated += 1
            except Exception as exc:
                print(f"[smriti] legacy faiss migration incomplete: {exc}", file=sys.stderr)
        if migrated:
            print(f"[smriti] migrated {migrated} faiss vectors to IDMap", file=sys.stderr)
        else:
            # Dimension changed or reconstruct unsupported — archive, start clean.
            if legacy:
                self._archive_stale()
        self._save()

    def _wrap_legacy_index(self):
        """Plain index file survived without map metadata — rebuild safely."""
        print("[smriti] plain faiss index without IDMap; archiving and rebuilding", file=sys.stderr)
        self._archive_stale()
        self.faiss_index = _new_index(self.dimension)
        self.vector_map = {}
        self.id_to_memory = {}
        self._next_id = 1
        self._save()

    def _archive_stale(self):
        for suffix in (".bak-dim", ".bak-legacy"):
            try:
                if os.path.exists(self.index_path):
                    os.replace(self.index_path, self.index_path + suffix)
                if os.path.exists(self.map_path):
                    os.replace(self.map_path, self.map_path + suffix)
                break
            except Exception:
                continue

    def _save(self):
        import faiss
        try:
            faiss.write_index(self.faiss_index, self.index_path)
        except Exception as exc:
            print(f"[smriti] faiss write failed: {exc}", file=sys.stderr)
            return
        try:
            with open(self.map_path, "w", encoding="utf-8") as f:
                json.dump(
                    {"version": 2, "dim": self.dimension, "next_id": self._next_id, "map": self.vector_map},
                    f,
                )
        except Exception as exc:
            print(f"[smriti] faiss map write failed: {exc}", file=sys.stderr)

    # -- embeddings ------------------------------------------------------
    def _embed_text(self, text: str):
        """Embed text using the configured provider, or stable hash fallback."""
        import numpy as np
        if self._provider is not None:
            try:
                vec = self._provider.embed(text)
            except Exception:
                vec = []
            if vec:
                return np.array(vec, dtype=np.float32)
        # Stable fallback (hash() is process-seeded; md5 is not).
        digest = hashlib.md5(text.encode("utf-8")).digest()
        dim = max(int(self.dimension or 64), 1)
        vec = [0.0] * dim
        for i in range(min(dim, len(digest) * 8)):
            bit = (digest[i // 8] >> (i % 8)) & 1
            vec[i] = 1.0 if bit else -1.0
        norm = (sum(v * v for v in vec) ** 0.5) or 1.0
        return np.array([v / norm for v in vec], dtype=np.float32)

    @staticmethod
    def _as_2d(arr, dim: int):
        import numpy as np
        a = np.ascontiguousarray(arr, dtype=np.float32)
        if a.size == 0:
            return a.reshape(0, dim)
        return a.reshape(-1, dim)

    # -- public API -------------------------------------------------------
    def add_embedding(self, memory_id: str, text: str) -> int:
        import numpy as np
        if self._provider is not None and int(getattr(self._provider, "dimension", 0) or 0) == 0:
            return -1
        embedding = self._as_2d(self._embed_text(text), self.dimension)
        if embedding.shape[0] == 0 or embedding.shape[1] != self.dimension:
            return -1
        # Re-adding refreshes the vector (Chroma path uses upsert semantics).
        if memory_id in self.vector_map:
            self.remove(memory_id)
        nid = int(self._next_id)
        self._next_id += 1
        try:
            if _is_idmap(self.faiss_index):
                self.faiss_index.add_with_ids(embedding, np.array([nid], dtype="int64"))
            else:
                self.faiss_index.add(embedding)
                nid = int(self.faiss_index.ntotal)
        except Exception as exc:
            print(f"[smriti] faiss add failed: {exc}", file=sys.stderr)
            return -1
        self.vector_map[memory_id] = nid
        self.id_to_memory[nid] = memory_id
        self._save()
        return nid

    def search(self, query: str, top_k: int = 20) -> List[Tuple[str, float]]:
        try:
            ntotal = int(getattr(self.faiss_index, "ntotal", 0) or 0)
        except Exception:
            return []
        if ntotal == 0 or top_k <= 0 or not (query or "").strip():
            return []
        if self._provider is not None and int(getattr(self._provider, "dimension", 0) or 0) == 0:
            return []
        try:
            query_embedding = self._as_2d(self._embed_text(query), self.dimension)
            if query_embedding.shape[1] != self.dimension:
                return []
            k = min(int(top_k), ntotal)
            scores, indices = self.faiss_index.search(query_embedding, k)
            results = []
            for score, idx in zip(scores[0], indices[0]):
                if int(idx) == -1:
                    continue
                memory_id = self.id_to_memory.get(int(idx))
                if memory_id is None:
                    # Defensive: map drifted (should not happen with IDMap).
                    continue
                results.append((memory_id, float(score)))
            return results
        except Exception as exc:
            print(f"[smriti] faiss search failed, keyword fallback will be used: {exc}", file=sys.stderr)
            return []

    def remove(self, memory_id: str) -> bool:
        if memory_id not in self.vector_map:
            return False
        nid = int(self.vector_map[memory_id])
        try:
            import numpy as np
            if _is_idmap(self.faiss_index):
                self.faiss_index.remove_ids(np.array([nid], dtype="int64"))
            else:
                # Plain index cannot delete — rebuild without this id.
                self._rebuild_without(memory_id)
                return True
        except Exception:
            # Last resort: rebuild index from remaining ids is not possible
            # without stored vectors, so drop mapping and rebuild empty.
            # Chroma remains the source of truth; FAISS is best-effort.
            try:
                self._rebuild_without(memory_id)
                return True
            except Exception as exc:
                print(f"[smriti] faiss remove failed: {exc}", file=sys.stderr)
                return False
        del self.vector_map[memory_id]
        self.id_to_memory.pop(nid, None)
        self._save()
        return True

    def _rebuild_without(self, _excluded: str):
        # Without persisted raw vectors a true rebuild needs re-embedding from
        # SQLite; callers (delete path) treat this as best-effort. Archive and
        # start clean rather than corrupt ordinals.
        print("[smriti] faiss plain-index remove; archiving index to avoid ordinal drift", file=sys.stderr)
        self._archive_stale()
        self.faiss_index = _new_index(self.dimension)
        self.vector_map = {}
        self.id_to_memory = {}
        self._next_id = 1
        self._save()

    def get_total(self) -> int:
        try:
            return int(self.faiss_index.ntotal)
        except Exception:
            return 0
