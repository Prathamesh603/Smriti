from typing import List, Dict, Any, Tuple
from smriti.database import Database
from smriti.faiss_manager import FAISSManager
from smriti.embeddings import embed_text


class HybridSearch:
    def __init__(self, db: Database, faiss: FAISSManager):
        self.db = db
        self.faiss = faiss
        self.keyword_weight = 0.5
        self.semantic_weight = 0.5

    def search(
        self,
        query: str,
        source: str = "all",
        time_filter: str = "all",
        top_k: int = 20,
        start_time: str | None = None,
        end_time: str | None = None,
        tags: List[str] | None = None,
    ) -> List[Dict[str, Any]]:
        if not query or not query.strip():
            return []
        keyword_results = self._keyword_search(query, source, time_filter, top_k * 2, start_time, end_time, tags)
        semantic_results = self._semantic_search(query, source, time_filter, top_k * 2, start_time, end_time, tags)
        
        combined = self._merge_results(keyword_results, semantic_results, top_k)
        
        return combined

    def _keyword_search(
        self,
        query: str,
        source: str,
        time_filter: str,
        limit: int, start_time: str | None, end_time: str | None, tags: List[str] | None
    ) -> Dict[str, float]:
        if not query or not query.strip():
            return {}
        results = self.db.search_memories(query, source, time_filter, limit, start_time, end_time, tags)
        scores = {}
        for r in results:
            rank = r.get("_rank", 0.0)
            scores[r["id"]] = max(0.0, -rank)
        return scores

    def _semantic_search(
        self,
        query: str,
        source: str,
        time_filter: str,
        top_k: int, start_time: str | None, end_time: str | None, tags: List[str] | None
    ) -> Dict[str, float]:
        faiss_results = self.faiss.search(query, top_k)
        
        if source != "all" or time_filter != "all" or start_time or end_time or tags:
            memories = self.db.list_memories(source=source, time_filter=time_filter, tags=tags,
                                              limit=10000, start_time=start_time, end_time=end_time)
            allowed_ids = {m["id"] for m in memories}
            faiss_results = [(mid, score) for mid, score in faiss_results if mid in allowed_ids]
        
        max_score = max([score for _, score in faiss_results]) if faiss_results else 1.0
        max_score = max_score or 1.0
        
        # FAISSManager uses IndexFlatL2 which returns distance (lower = better)
        # So we invert: higher normalized score = more similar
        return {mid: 1.0 - (score / max_score) for mid, score in faiss_results}

    def _merge_results(
        self,
        keyword_results: Dict[str, float],
        semantic_results: Dict[str, float],
        top_k: int
    ) -> List[Dict[str, Any]]:
        all_ids = set(keyword_results.keys()) | set(semantic_results.keys())
        
        scored = {}
        for mid in all_ids:
            kw = keyword_results.get(mid, 0.0)
            sem = semantic_results.get(mid, 0.0)
            scored[mid] = (kw * self.keyword_weight) + (sem * self.semantic_weight)
        
        sorted_ids = sorted(scored.keys(), key=lambda x: scored[x], reverse=True)[:top_k]
        
        all_memories = {m["id"]: m for m in self.db.get_memories_by_ids(sorted_ids)}
        return [all_memories[mid] for mid in sorted_ids if mid in all_memories]
