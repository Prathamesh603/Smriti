"""Smriti - Unified Backend with Groq Summary"""
import os
import sys
import uuid
import json
from pathlib import Path
from datetime import datetime
from typing import Optional, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import Groq

from smriti.paths import backend_dir, config_path
BASE_DIR = backend_dir()
CONFIG_PATH = config_path()

load_dotenv(BASE_DIR / ".env")

app = FastAPI(title="Smriti", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:1420", "http://localhost"],
    # allow_origins matches exact strings only (no wildcards), so the
    # extension + dashboard origins go through the regex instead:
    #   - any chrome-extension:// id (32 chars of a-p)
    #   - the content-script pages (X / Twitter / Gmail) — MV3 content
    #     scripts fetch with the page's origin, so these must be allowed
    #   - local dev servers (Vite 5173, Tauri 1420)
    allow_origin_regex=(
        r"^chrome-extension://[a-p]{32}$"
        r"|^https://(x\.com|twitter\.com|mail\.google\.com)$"
        r"|^http://(localhost|127\.0\.0\.1|tauri\.localhost):(5173|1420)?$"
        r"|^http://tauri\.localhost$"
        r"|^tauri://localhost$"
    ),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
try:
    groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None
except TypeError as _groq_init_err:
    # groq<0.11 passes `proxies` to httpx>=0.28 which removed it — the
    # backend must still start (store/search fall back to keyword mode).
    # Fix properly with: pip install -U groq httpx
    print(f"Groq init failed ({_groq_init_err}); summaries use fallback.", file=sys.stderr)
    groq_client = None
except Exception as _groq_init_err:
    print(f"Groq init failed: {_groq_init_err}", file=sys.stderr)
    groq_client = None

# Short captures (e.g. 1-2 line X posts) skip the Groq summary call entirely —
# the content itself IS the summary. One LLM round-trip saved per capture.
# Override with SMRITI_SUMMARY_MIN_CHARS env (0 = always summarize).
try:
    SUMMARY_MIN_CHARS = int(os.getenv("SMRITI_SUMMARY_MIN_CHARS", "300"))
except ValueError:
    SUMMARY_MIN_CHARS = 300


def _short_summary(source: str, title: str, url: str, content: str) -> dict:
    """LLM-free summary for short content. Same shape as the Groq path."""
    return {
        "summary": content[:500] or f"{source}: {title or url[:100]}",
        "tags": [source],
        "type": "post" if source == "x" else ("email" if source == "email" else "unknown"),
        "importance": 0.5,
    }


def apply_groq_key(key: str) -> None:
    """Activate a Groq key at runtime and persist it to backend/.env."""
    global GROQ_API_KEY, groq_client
    os.environ["GROQ_API_KEY"] = key
    GROQ_API_KEY = key
    try:
        groq_client = Groq(api_key=key)
    except Exception as exc:
        # httpx/groq version mismatch (e.g. `proxies` kwarg) — persist the
        # key anyway; summaries fall back until deps are upgraded.
        print(f"Groq client init failed ({exc}); key saved, summaries use fallback.", file=sys.stderr)
        groq_client = None

    env_path = BASE_DIR / ".env"
    lines = []
    if env_path.exists():
        lines = [
            l for l in env_path.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.strip().startswith("GROQ_API_KEY=")
        ]
    lines.append(f"GROQ_API_KEY={key}")
    env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


class StoreRequest(BaseModel):
    url: str
    title: Optional[str] = ""
    content: str
    timestamp: Optional[str] = None
    extra: dict = {}


class SearchRequest(BaseModel):
    query: str
    source: str = "all"
    time_filter: str = "all"
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    tags: Optional[List[str]] = None
    top_k: int = 20


class ListRequest(BaseModel):
    source: str = "all"
    time_filter: str = "all"
    tags: Optional[List[str]] = None
    limit: int = 20
    offset: int = 0
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    min_importance: Optional[float] = None


def _detect_source(url: str, title: str, content: str) -> str:
    url_lower = url.lower()
    title_lower = title.lower()
    combined = (url_lower + " " + title_lower + " " + content[:500]).lower()
    
    if "chatgpt.com" in url_lower or "chat.openai.com" in url_lower:
        return "chatgpt"
    elif "claude.ai" in url_lower or "console.anthropic.com" in url_lower:
        return "claude"
    elif "gemini.google.com" in url_lower or "aistudio.google.com" in url_lower:
        return "gemini"
    elif "x.com" in url_lower or "twitter.com" in url_lower:
        return "x"
    elif "youtube.com" in url_lower:
        return "youtube"
    elif "gmail.com" in url_lower or "mail.google.com" in url_lower:
        return "email"
    elif "github.com" in url_lower:
        return "github"
    elif "notion.so" in url_lower:
        return "notion"
    elif "vscode" in combined or "visual studio" in combined:
        return "vscode"
    else:
        return "web"


def _generate_summary_with_groq(url: str, title: str, content: str, source: str) -> dict:
    if not groq_client:
        return {
            "summary": f"{source}: {title or url}",
            "tags": [source],
            "type": "unknown",
            "importance": 0.5
        }
    
    prompt = f"""You are a memory organizer. Analyze the following content and return a JSON object with these fields:

{{
  "summary": "A concise 1-2 sentence summary of the content (max 200 chars) depends on the content can be more then 200 chat only when really needed for better context",
  "type": "conversation | post | bookmark | reply | article | note | email | session | video",
  "tags": ["tag1", "tag2", "tag3"] - relevant keywords as array,
  "importance": 0.5 - float 0-1 based on how important this memory is
}}

Content to analyze:
URL: {url}
Title: {title}
Content: {content[:2000]}

Rules:
- type: conversation for chat apps (chatgpt, claude, gemini), post for social media, article for web pages, email for mail, video for youtube, session for code/terminal
- tags: 3-5 relevant tags, lowercase, no spaces
- importance: 0.8-1.0 for important work, 0.5-0.7 for casual, 0.2-0.4 for trivial
- summary: must be factual, no fluff
- Return ONLY valid JSON, no markdown, no explanation"""

    try:
        response = groq_client.chat.completions.create(
            model=os.getenv("SUMMARY_MODEL", "openai/gpt-oss-120b"),
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=300
        )
        
        text = response.choices[0].message.content.strip()
        
        # Remove markdown code blocks if present
        if "```" in text:
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
            text = text.strip()
        
        return json.loads(text)
    
    except Exception as e:
        print(f"Groq error: {e}")
        return {
            "summary": f"{source}: {title or url[:100]}",
            "tags": [source],
            "type": "unknown",
            "importance": 0.5
        }


def _generate_memory_id(source: str) -> str:
    return f"{source}-{str(uuid.uuid4())[:8]}"


def _memory_preview(memory: dict) -> dict:
    """Small retrieval payload; clients fetch `/api/memory/{id}` for raw data."""
    return {
        "id": memory["id"], "source": memory["source"], "type": memory.get("type"),
        "title": memory.get("title", ""), "summary": memory.get("summary", ""),
        "tags": memory.get("tags", []), "timestamp": memory.get("timestamp", ""),
        "importance": memory.get("importance", 0.5), "word_count": memory.get("word_count", 0),
    }


class StoreUrlRequest(BaseModel):
    url: str


@app.post("/api/store-from-url")
def store_from_url(req: StoreUrlRequest):
    from playwright.sync_api import sync_playwright
    
    content = ""
    title = ""
    
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            
            try:
                page.goto(req.url, wait_until="networkidle", timeout=30000)
                page.wait_for_timeout(3000)  # Wait for JS to render
                content = page.inner_text("body")
                title = page.title()
            except Exception as e:
                # Fallback: just get what we can
                try:
                    content = page.inner_text("body")
                    title = page.title()
                except:
                    pass
            finally:
                browser.close()
    except Exception as e:
        print(f"Playwright error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch page: {str(e)}")
    
    if not content:
        raise HTTPException(status_code=400, detail="Could not extract content from page")
    
    # Clean content
    content = content.replace('\t', ' ').replace('\n{3,}', '\n\n').strip()
    content = content[:15000]
    
    return store_content(StoreRequest(
        url=req.url,
        title=title,
        content=content
    ))


@app.post("/api/store")
def store_content(req: StoreRequest):
    content = req.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Cannot store empty page content")

    timestamp = req.timestamp or datetime.utcnow().isoformat()
    
    source = _detect_source(req.url, req.title, content)
    memory_id = _generate_memory_id(source)

    if 0 < SUMMARY_MIN_CHARS and len(content) <= SUMMARY_MIN_CHARS:
        summary_data = _short_summary(source, req.title, req.url, content)
        summary_skipped = True
    else:
        summary_data = _generate_summary_with_groq(req.url, req.title, content, source)
        summary_skipped = False
    
    raw_data = {
        "url": req.url,
        "title": req.title,
        "content": content,
        "timestamp": timestamp,
        "extra": req.extra
    }
    
    memory = {
        "id": memory_id,
        "source": source,
        "type": summary_data.get("type", "unknown"),
        "title": req.title or req.url,
        "summary": summary_data.get("summary", f"{source}: {req.title or req.url[:100]}"),
        "metadata": {
            "url": req.url,
            "extra": req.extra,
            "stored_at": datetime.utcnow().isoformat()
        },
        "raw_data": raw_data,
        "tags": summary_data.get("tags", [source]),
        "timestamp": timestamp,
        "word_count": len(content.split()),
        "importance": summary_data.get("importance", 0.5)
    }
    
    from smriti.database import Database
    
    db = Database()
    db.insert_memory(memory)
    # A failed embedding must never lose the raw memory. Keyword search still
    # works, and the item can be embedded later after the model is available.
    indexed = False
    if os.getenv("SMRITI_SEMANTIC_SEARCH", "0") == "1":
        try:
            from smriti.chunker import chunk_text
            from smriti.rag_store import RAGStore

            chunks = chunk_text(content, chunk_size=800, chunk_overlap=200)
            rag = RAGStore()
            added = rag.add_chunks(memory_id, source, chunks)
            indexed = added > 0
        except Exception as exc:
            print(f"Embedding skipped for {memory_id}: {exc}", file=sys.stderr)
        # Legacy memory-level FAISS kept in sync best-effort so older
        # hybrid search keeps working until backfill/re-embed completes.
        try:
            from smriti.faiss_manager import FAISSManager
            FAISSManager().add_embedding(memory_id, f"{memory.get('title', '')} {memory.get('summary', '')} {content[:2000]}")
        except Exception as exc:
            print(f"FAISS index skipped for {memory_id}: {exc}", file=sys.stderr)

    # Temporal entity-graph: extract entities/triples so memories become
    # associative. Best-effort; a failure here never loses the raw memory.
    graph_indexed = False
    try:
        from smriti.extraction import extract_knowledge
        from smriti.memory_graph import MemoryGraph

        kg = extract_knowledge(req.url, req.title or "", content[:3000], memory["summary"])
        stats = MemoryGraph(db).ingest(memory_id, timestamp, kg)
        graph_indexed = stats["entities"] > 0
    except Exception as exc:
        print(f"Graph extraction skipped for {memory_id}: {exc}", file=sys.stderr)

    return {
        "id": memory_id,
        "source": source,
        "status": "stored",
        "summary": memory["summary"],
        "tags": memory["tags"],
        "indexed": indexed,
        "graph_indexed": graph_indexed,
        "summary_skipped": summary_skipped,
    }


@app.post("/api/search")
def search_memories(req: SearchRequest):
    """Hybrid search: Chroma chunk semantics (primary) + FTS keyword.

    Never 500s on embedding failure — degrades to keyword and reports the
    actual mode so the Tauri UI can show it. This mirrors the MCP
    memory_search ranking (reciprocal-rank fusion) so desktop and agents
    see consistent results.
    """
    import traceback
    from smriti.database import Database
    db = Database()
    if os.getenv("SMRITI_SEMANTIC_SEARCH", "0") == "1":
        # 1) Chunk-level RAG fusion (primary since store writes Chroma).
        try:
            from smriti.rag_store import RAGStore
            rag = RAGStore()
            chunk_hits = rag.search(req.query, top_k=max(req.top_k * 2, 10)) if rag.collection is not None else []
            keyword_results = db.search_memories(
                req.query, req.source, req.time_filter, req.top_k * 2,
                req.start_time, req.end_time, req.tags,
            )
            if chunk_hits:
                kw_ranked = {m["id"]: 1.0 / (1.0 + i) for i, m in enumerate(keyword_results)}
                sem_ranked: dict = {}
                for i, (_cid, _dist, meta) in enumerate(chunk_hits):
                    sem_ranked.setdefault(meta.get("memory_id"), 1.0 / (1.0 + i))
                scored = {
                    mid: kw_ranked.get(mid, 0.0) * 0.5 + sem_ranked.get(mid, 0.0) * 0.5
                    for mid in set(kw_ranked) | set(sem_ranked)
                }
                ranked_ids = sorted(scored, key=scored.get, reverse=True)[: req.top_k * 2]
                by_id = {m["id"]: m for m in db.get_memories_by_ids(ranked_ids)}
                # Respect source/time/tag filters when they are set (keyword
                # results already carry them; semantic ids need re-check).
                if req.source != "all" or req.time_filter != "all" or req.start_time or req.end_time or req.tags:
                    allowed = {
                        m["id"] for m in db.list_memories(
                            source=req.source, time_filter=req.time_filter, tags=req.tags,
                            limit=10000, start_time=req.start_time, end_time=req.end_time,
                        )
                    }
                else:
                    allowed = None
                results = []
                for mid in sorted(scored, key=scored.get, reverse=True):
                    m = by_id.get(mid)
                    if not m:
                        continue
                    if allowed is not None and mid not in allowed:
                        continue
                    results.append(m)
                    if len(results) >= req.top_k:
                        break
                try:
                    db.touch_memories([m["id"] for m in results])
                except Exception:
                    pass
                return {"results": [_memory_preview(m) for m in results], "count": len(results), "search_mode": "hybrid_rag"}
        except Exception as exc:
            print(f"RAG search unavailable, trying FAISS: {exc}", file=sys.stderr)
            traceback.print_exc()
        # 2) Legacy memory-level FAISS hybrid.
        try:
            from smriti.faiss_manager import FAISSManager
            from smriti.hybrid_search import HybridSearch
            results = HybridSearch(db, FAISSManager()).search(
                req.query, req.source, req.time_filter, req.top_k,
                req.start_time, req.end_time, req.tags
            )
            return {"results": [_memory_preview(m) for m in results], "count": len(results), "search_mode": "hybrid_faiss"}
        except Exception as exc:
            print(f"Semantic search unavailable; using keyword search: {exc}", file=sys.stderr)
            traceback.print_exc()
            results = db.search_memories(
                req.query, req.source, req.time_filter, req.top_k,
                req.start_time, req.end_time, req.tags
            )
            return {"results": [_memory_preview(m) for m in results], "count": len(results), "search_mode": "keyword"}
    results = db.search_memories(
        req.query, req.source, req.time_filter, req.top_k,
        req.start_time, req.end_time, req.tags
    )
    return {"results": [_memory_preview(item) for item in results], "count": len(results), "search_mode": "keyword"}


@app.post("/api/list")
def list_memories(req: ListRequest):
    from smriti.database import Database
    
    db = Database()
    memories = db.list_memories(req.source, req.time_filter, req.tags, req.limit, req.offset,
                                req.start_time, req.end_time, req.min_importance)
    return {"memories": [_memory_preview(item) for item in memories], "count": len(memories)}


@app.get("/api/memory/{memory_id}")
def get_memory(memory_id: str):
    from smriti.database import Database
    
    db = Database()
    memory = db.get_memory(memory_id)
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")
    return memory


@app.delete("/api/memory/{memory_id}")
def delete_memory(memory_id: str):
    from smriti.database import Database
    
    db = Database()
    
    if not db.delete_memory(memory_id):
        raise HTTPException(status_code=404, detail="Memory not found")
    
    # Vector cleanup is best-effort across every store — never fail the delete.
    # remove_everywhere (not remove_by_memory): after a provider switch or
    # with embeddings off, the active collection may not hold the vectors.
    try:
        from smriti.rag_store import RAGStore
        RAGStore().remove_everywhere(memory_id)
    except Exception:
        pass
    try:
        from smriti.faiss_manager import FAISSManager
        FAISSManager().remove(memory_id)
    except Exception:
        pass
    try:
        from smriti.faiss_chunk_manager import FAISSChunkManager
        FAISSChunkManager().remove_by_memory(memory_id)
    except Exception:
        pass

    return {"status": "deleted"}


@app.get("/api/stats")
def get_stats(source: str = "all", time_range: str = "all"):
    from smriti.database import Database
    
    db = Database()
    return db.get_stats(source, time_range)


@app.get("/api/sources")
def get_sources():
    from smriti.database import Database
    
    db = Database()
    return db.list_memories(source="all", time_filter="all", limit=1000)


@app.get("/api/facets")
def get_facets(time_filter: str = "all", start_time: Optional[str] = None, end_time: Optional[str] = None):
    """List every source and tag with counts for fast agent-side filtering."""
    from smriti.database import Database
    return Database().get_facets(time_filter, start_time, end_time)


@app.get("/api/graph/facts/{name}")
def get_facts(name: str, as_of: Optional[str] = None):
    """Temporal facts about an entity. Pass as_of (ISO datetime) for time-travel:
    only facts that were valid at that moment."""
    from smriti.database import Database
    from smriti.memory_graph import MemoryGraph
    facts = MemoryGraph(Database()).facts_about(name, as_of)
    return {"entity": name, "as_of": as_of, "count": len(facts), "facts": facts}


@app.get("/api/graph/overview")
def get_graph_overview(limit: int = 60):
    """Top entities + edges between them for graph visualization."""
    from smriti.database import Database
    from smriti.memory_graph import MemoryGraph
    limit = min(max(limit, 5), 150)
    return MemoryGraph(Database()).overview(limit)


@app.get("/api/graph/related/{memory_id}")
def get_related(memory_id: str, limit: int = 10):
    """Spreading activation: memories associated via shared entities."""
    from smriti.database import Database
    from smriti.memory_graph import MemoryGraph
    db = Database()
    if not db.get_memory(memory_id):
        raise HTTPException(status_code=404, detail="Memory not found")
    related = MemoryGraph(db).related_memories([memory_id], limit=limit)
    return {"memory_id": memory_id, "count": len(related),
            "results": [_memory_preview(item) | {"assoc_score": item["_assoc_score"]} for item in related]}


# ── Embedding Provider Configuration ──────────────────────────────────────

class EmbeddingConfigRequest(BaseModel):
    provider: str  # "gemini" | "cohere" | "ollama" | "local"
    api_key: Optional[str] = None
    api_url: Optional[str] = None


class EmbeddingValidateRequest(BaseModel):
    provider: str
    api_key: Optional[str] = None
    api_url: Optional[str] = None


class EmbeddingPullModelRequest(BaseModel):
    model: Optional[str] = "nomic-embed-text"
    api_url: Optional[str] = "http://localhost:11434"


class EmbeddingInstallLocalRequest(BaseModel):
    pass


@app.get("/api/embedding/providers")
def embedding_providers():
    """All providers with upfront availability + the recommended pick.

    Lets the UI disable impossible options (Local in slim exe, Ollama when
    down, API providers without a key) instead of failing after the click.
    """
    from smriti.embedding_provider import (
        get_available_providers, provider_availability,
    )
    out = []
    for p in get_available_providers():
        avail = provider_availability(p.id)
        out.append({**p.to_dict(), **avail, "recommended": p.id == "gemini"})
    return {"providers": out}


@app.get("/api/embedding/status")
def embedding_status():
    """Return current embedding provider status + ONE state for the UI dot.

    state: ready | needs_key | needs_download | indexing | disabled | error
    Back-compat: provider/working/error/semantic_search_enabled unchanged.
    """
    from smriti.embedding_provider import (
        create_provider,
        _load_provider_config,
        _get_provider_name,
        get_provider_by_id,
    )

    config = _load_provider_config()
    embedding = config.get("embedding", {})
    provider_name = _get_provider_name()

    info = get_provider_by_id(provider_name)
    working = False
    error = None

    try:
        provider = create_provider(provider_name)
        # embed() directly: validate() swallows the reason and returns False.
        provider.embed("validation test")
        working = True
    except Exception as e:
        working = False
        try:
            from smriti.embedding_provider import friendly_embedding_error
            error = friendly_embedding_error(provider_name, e)
        except Exception:
            error = str(e)

    # Inline RAG coverage so the UI shows one dot, not two tabs of pills.
    total_memories = 0
    indexed_memories = 0
    backfill_running = False
    try:
        stats = _rag_index_stats()
        total_memories = stats["total_memories"]
        indexed_memories = stats["indexed_memories"]
        with _backfill_lock():
            backfill_running = bool(_BACKFILL_STATE.get("running"))
    except Exception:
        pass
    needs_backfill = total_memories > indexed_memories

    if provider_name == "none":
        state, headline = "disabled", "Keyword search only — semantic search is off"
    elif not working:
        if info and info.requires_api_key and not error:
            state, headline = "needs_key", f"{info.name} needs an API key"
        elif error and ("api key" in error.lower() or "rejected" in error.lower()):
            state, headline = "needs_key", error
        else:
            state, headline = "error", error or "Embedding provider not working"
    elif backfill_running:
        state, headline = "indexing", f"Indexing memories… {indexed_memories}/{total_memories}"
    elif needs_backfill and total_memories:
        state, headline = "indexing", f"{total_memories - indexed_memories} memories waiting to be indexed"
    else:
        name = info.name if info else provider_name
        state, headline = "ready", f"Semantic search on · {name}"

    return {
        "provider": provider_name,
        "model": embedding.get("model", ""),
        "dimension": info.dimension if info else embedding.get("dimension", 0),
        "semantic_search_enabled": provider_name != "none",
        "working": working,
        "error": error,
        "provider_info": info.to_dict() if info else None,
        "state": state,
        "headline": headline,
        "total_memories": total_memories,
        "indexed_memories": indexed_memories,
        "needs_backfill": needs_backfill,
        "backfill_running": backfill_running,
    }


@app.post("/api/embedding/config")
def embedding_config(req: EmbeddingConfigRequest):
    """Switch embedding provider and save configuration."""
    import json
    from smriti.embedding_provider import get_provider_by_id, _get_provider_api_key, create_provider
    
    # Normalize provider name
    provider_id = req.provider.lower() if req.provider else "none"
    if provider_id == "skip":
        provider_id = "none"

    info = get_provider_by_id(provider_id)
    if not info:
        raise HTTPException(status_code=400, detail=f"Unknown provider: {req.provider}")
    
    api_key = req.api_key or _get_provider_api_key(provider_id)
    
    # Validate API key if required
    if info.requires_api_key and not api_key:
        raise HTTPException(
            status_code=400,
            detail=f"{info.name} requires a Gemini API key. Get a free key at https://aistudio.google.com/apikey"
        )
    
    # Validate the API key & configuration — call embed() directly (not
    # validate(), which swallows the reason and returns False).
    try:
        provider = create_provider(provider_id, api_key=api_key, api_url=req.api_url)
        provider.embed("validation test")
    except HTTPException:
        raise
    except Exception as e:
        err_msg = str(e)
        if "API key not valid" in err_msg or "INVALID_ARGUMENT" in err_msg or "API_KEY_INVALID" in err_msg:
            err_msg = "Invalid Gemini API key. Please get a valid API key from https://aistudio.google.com/apikey (Note: Groq keys starting with gsk_ do not work for Gemini embeddings)."
        elif "not found" in err_msg.lower() and "model" in err_msg.lower():
            err_msg = f"{err_msg} (model retired — update backend to gemini-embedding-001)"
        raise HTTPException(status_code=400, detail=f"Validation failed: {err_msg}")
    
    # Update config.json — frozen: exe-side override (found first on next
    # read); dev: backend/config.json. Never write into _internal/.
    from smriti.paths import config_path as _resolve_config_path
    cfg_file = _resolve_config_path()
    try:
        text = cfg_file.read_text(encoding="utf-8")
        config = json.loads(text)
    except Exception:
        config = {}
    
    config["embedding"] = {
        "provider": provider_id,
        "model": info.name.lower().replace(" ", "-").replace("(", "").replace(")", ""),
        "dimension": info.dimension,
        "semantic_search_enabled": provider_id != "none",
    }
    cfg_file.write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")

    # Save API key/URL to .env
    env_path = BASE_DIR / ".env"
    lines = []
    if env_path.exists():
        lines = [
            l for l in env_path.read_text(encoding="utf-8").splitlines()
            if not l.strip().startswith(f"{provider_id.upper()}_EMBEDDING_")
            and not l.strip().startswith("SMRITI_SEMANTIC_SEARCH=")
        ]

    if req.api_key:
        lines.append(f"{provider_id.upper()}_EMBEDDING_API_KEY={req.api_key}")
        os.environ[f"{provider_id.upper()}_EMBEDDING_API_KEY"] = req.api_key
    if req.api_url:
        lines.append(f"{provider_id.upper()}_EMBEDDING_URL={req.api_url}")
        os.environ[f"{provider_id.upper()}_EMBEDDING_URL"] = req.api_url

    # Persist the semantic flag: the MCP server is a separate OS process
    # (exe --mcp per agent session) and only sees this process's live
    # os.environ if it inherits it — .env via load_dotenv is the reliable
    # channel, so memory_search flips to hybrid there too after a restart.
    flag = "0" if provider_id == "none" else "1"
    lines.append(f"SMRITI_SEMANTIC_SEARCH={flag}")
    os.environ["SMRITI_SEMANTIC_SEARCH"] = flag

    env_path.write_text("\n".join(lines) + "\n" if lines else "", encoding="utf-8")

    # Drop cached provider/model + stale Chroma collection handle so the next
    # search uses the new provider immediately (no restart, no reload storm).
    try:
        from smriti.embedding_provider import clear_provider_cache
        clear_provider_cache()
    except Exception:
        pass
    try:
        from smriti.rag_store import RAGStore
        RAGStore.reset_instance()
    except Exception:
        pass

    # Auto-backfill: a fresh provider has 0% coverage until every old memory
    # is embedded. Kick it off in the background now so RAG + MCP hybrid
    # search go live progressively without a second user action.
    backfill_started = False
    if provider_id != "none":
        try:
            stats = _rag_index_stats()
            if stats["total_memories"] > stats["indexed_memories"]:
                with _backfill_lock():
                    already = _BACKFILL_STATE.get("running")
                if not already:
                    from datetime import datetime as _dt
                    import threading
                    with _backfill_lock():
                        _BACKFILL_STATE.update({
                            "running": True, "total": 0, "processed": 0, "indexed": 0,
                            "failed": 0, "started_at": _dt.utcnow().isoformat(),
                            "finished_at": None, "error": None,
                        })
                    t = threading.Thread(target=_run_backfill, args=(10000, False), daemon=True)
                    t.start()
                    backfill_started = True
        except Exception as exc:
            print(f"[smriti] auto-backfill skipped: {exc}", file=sys.stderr)

    return {
        "ok": True,
        "provider": provider_id,
        "model": info.name,
        "dimension": info.dimension,
        "backfill_started": backfill_started,
    }


@app.post("/api/embedding/validate")
def embedding_validate(req: EmbeddingValidateRequest):
    """Test embedding provider configuration without saving."""
    try:
        from smriti.embedding_provider import create_provider, friendly_embedding_error
        provider = create_provider(req.provider, api_key=req.api_key, api_url=req.api_url)
        # Call embed() directly so the real API error (not just False) reaches the UI.
        provider.embed("validation test")
        return {"ok": True}
    except Exception as e:
        try:
            from smriti.embedding_provider import friendly_embedding_error
            return {"ok": False, "error": friendly_embedding_error(req.provider, e)}
        except Exception:
            return {"ok": False, "error": str(e)}


@app.post("/api/embedding/ollama-pull")
def embedding_ollama_pull(req: EmbeddingPullModelRequest):
    """Pull a model via Ollama API. Honors the requested model + URL."""
    try:
        from smriti.embedding_provider import OllamaProvider
        url = (req.api_url or OllamaProvider.DEFAULT_URL).rstrip("/")
        model = (req.model or OllamaProvider.MODEL).strip()
        if not OllamaProvider.is_running(url):
            raise HTTPException(
                status_code=400,
                detail=f"Ollama isn't running at {url} — start Ollama first (winget install Ollama.Ollama), then retry.",
            )
        message = OllamaProvider.pull_model(model, url)
        return {"ok": True, "message": message}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to pull model: {str(e)}")


@app.post("/api/embedding/install-local")
def embedding_install_local(req: EmbeddingInstallLocalRequest):
    """Install torch and sentence-transformers for local embedding.

    Idempotent: returns ok immediately when imports already work.
    Refuses inside the frozen slim exe (no pip aboard) with the real reason.
    """
    try:
        from smriti.paths import is_frozen
        if is_frozen():
            raise HTTPException(
                status_code=400,
                detail="Local model isn't bundled in this install and can't be pip-installed from the app. Use Gemini (free, no download) or Ollama instead.",
            )
        try:
            import torch  # noqa: F401
            import sentence_transformers  # noqa: F401
            return {"ok": True, "message": "Already installed"}
        except ImportError:
            pass
        import subprocess
        result = subprocess.run(
            [sys.executable, "-m", "pip", "install", "torch", "sentence-transformers"],
            capture_output=True,
            text=True,
            timeout=600,
        )
        if result.returncode != 0:
            raise RuntimeError((result.stderr or result.stdout or "pip failed")[-2000:])
        return {"ok": True, "message": "Installed successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Installation failed: {str(e)}")


# ── RAG index status + backfill ──────────────────────────────────────────

class BackfillRequest(BaseModel):
    limit: int = 10000
    force: bool = False


class RagTestRequest(BaseModel):
    query: str
    top_k: int = 5
    source: str = "all"
    memory_ids: Optional[List[str]] = None


_BACKFILL_STATE: dict = {
    "running": False,
    "total": 0,
    "processed": 0,
    "indexed": 0,
    "failed": 0,
    "started_at": None,
    "finished_at": None,
    "error": None,
}
_BACKFILL_LOCK = None


def _backfill_lock():
    global _BACKFILL_LOCK
    if _BACKFILL_LOCK is None:
        import threading
        _BACKFILL_LOCK = threading.Lock()
    return _BACKFILL_LOCK


def _rag_index_stats() -> dict:
    """Memories total vs chunk-indexed — portable, never raises."""
    from smriti.database import Database
    total_memories = 0
    try:
        total_memories = int(Database().get_stats().get("total", 0))
    except Exception:
        pass
    indexed_memories = 0
    total_chunks = 0
    collection = None
    try:
        from smriti.rag_store import RAGStore
        rag = RAGStore()
        collection = rag.collection_name
        total_chunks = int(rag.get_total())
        if rag.collection is not None and total_chunks > 0:
            # Chunk ids are "{memory_id}:chunk:{i}" — paginate, desktop scale.
            seen: set = set()
            offset = 0
            page = 2000
            while True:
                try:
                    res = rag.collection.get(limit=page, offset=offset)
                except TypeError:
                    res = rag.collection.get()
                    offset = -1  # old chromadb without pagination
                ids = (res or {}).get("ids", []) if isinstance(res, dict) else []
                if not ids:
                    break
                for cid in ids:
                    mem_id, _, _ = str(cid).rpartition(":chunk:")
                    if mem_id:
                        seen.add(mem_id)
                if offset < 0 or len(ids) < page:
                    break
                offset += page
            indexed_memories = len(seen)
    except Exception as exc:
        print(f"[smriti] rag stats failed: {exc}", file=sys.stderr)
    return {
        "total_memories": total_memories,
        "indexed_memories": indexed_memories,
        "total_chunks": total_chunks,
        "collection": collection,
    }


@app.get("/api/rag/status")
def rag_status():
    """How much of the library is chunk-indexed for RAG.

    Lets the settings UI show `memories total vs RAG indexed` and offer a
    backfill when the user enables embeddings after saving memories.
    """
    from smriti.embedding_provider import _load_provider_config, get_provider_by_id
    stats = _rag_index_stats()
    provider = "none"
    dimension = 0
    try:
        cfg = _load_provider_config().get("embedding", {})
        provider = str(cfg.get("provider", "none") or "none")
        info = get_provider_by_id(provider)
        dimension = int(info.dimension) if info else int(cfg.get("dimension", 0) or 0)
    except Exception:
        pass
    total = stats["total_memories"]
    indexed = stats["indexed_memories"]
    with _backfill_lock():
        backfill = dict(_BACKFILL_STATE)
    return {
        **stats,
        "provider": provider,
        "dimension": dimension,
        "coverage": (indexed / total) if total else 1.0,
        "needs_backfill": total > indexed,
        "backfill": backfill,
    }


def _run_backfill(limit: int, force: bool):
    state = _BACKFILL_STATE
    try:
        from smriti.database import Database
        from smriti.rag_store import RAGStore
        from smriti.chunker import chunk_text
        db = Database()
        rag = RAGStore()
        if rag.collection is None:
            raise RuntimeError("RAG store unavailable (chromadb missing or locked)")
        memories = db.list_memories(limit=max(int(limit), 1))
        with _backfill_lock():
            state["total"] = len(memories)
        for mem in memories:
            raw = (mem.get("raw_data") or {}).get("content", "") or mem.get("summary", "")
            if not raw or not raw.strip():
                skip = True
            elif not force:
                try:
                    existing = rag.collection.get(where={"memory_id": mem["id"]})
                    skip = bool(existing and existing.get("ids"))
                except Exception:
                    skip = False
            else:
                skip = False
            if not skip:
                try:
                    chunks = chunk_text(raw, chunk_size=800, chunk_overlap=200)
                    added = rag.add_chunks(mem["id"], mem.get("source", "unknown"), chunks)
                    with _backfill_lock():
                        if added:
                            state["indexed"] += 1
                        else:
                            state["failed"] += 1
                except Exception as exc:
                    print(f"[smriti] backfill failed {mem['id']}: {exc}", file=sys.stderr)
                    with _backfill_lock():
                        state["failed"] += 1
            with _backfill_lock():
                state["processed"] += 1
    except Exception as exc:
        with _backfill_lock():
            state["error"] = str(exc)
    finally:
        from datetime import datetime as _dt
        with _backfill_lock():
            state["running"] = False
            state["finished_at"] = _dt.utcnow().isoformat()


@app.post("/api/rag/backfill")
def rag_backfill(req: BackfillRequest):
    """Index all unindexed memories for RAG in a background thread.

    Synchronous embedding of a whole library takes minutes (model load +
    per-chunk encode), far beyond a UI fetch timeout — hence background +
    poll via GET /api/rag/status. 409 while a run is active.
    """
    from datetime import datetime as _dt
    with _backfill_lock():
        if _BACKFILL_STATE["running"]:
            raise HTTPException(status_code=409, detail="Backfill already running")
        _BACKFILL_STATE.update({
            "running": True, "total": 0, "processed": 0, "indexed": 0,
            "failed": 0, "started_at": _dt.utcnow().isoformat(),
            "finished_at": None, "error": None,
        })
    import threading
    t = threading.Thread(target=_run_backfill, args=(req.limit, req.force), daemon=True)
    t.start()
    return {"started": True}


@app.post("/api/rag/test")
def rag_test(req: RagTestRequest):
    """Pure RAG retrieval probe — chunk search ONLY, no keyword mixing.

    Powers the settings test console so users see exactly what the vector
    index returns (distances included). Never falls back to keyword: an
    empty/unavailable index returns count 0 with a note.
    """
    from smriti.database import Database
    from smriti.rag_store import RAGStore
    if not (req.query or "").strip():
        raise HTTPException(status_code=400, detail="query must not be empty")
    top_k = max(min(int(req.top_k or 5), 20), 1)
    rag = RAGStore()
    if rag.collection is None:
        return {"mode": "rag", "count": 0, "results": [],
                "note": "RAG store unavailable (chromadb missing or locked)"}
    try:
        hits = rag.search(
            req.query, top_k=top_k,
            memory_ids=req.memory_ids or None,
            source=req.source if req.source and req.source != "all" else None,
        )
    except Exception as exc:
        print(f"[smriti] rag test failed: {exc}", file=sys.stderr)
        return {"mode": "rag", "count": 0, "results": [],
                "note": f"RAG query failed: {exc}"}
    if not hits:
        return {"mode": "rag", "count": 0, "results": [],
                "note": "No chunk embeddings matched (index empty or provider off?)"}
    db = Database()
    mem_ids = sorted({meta.get("memory_id", "") for _, _, meta in hits if meta.get("memory_id")})
    titles = {m["id"]: (m.get("title", ""), m.get("source", "")) for m in db.get_memories_by_ids(mem_ids)}
    grouped: dict = {}
    for chunk_id, distance, meta in hits:
        mid = meta.get("memory_id", "")
        title, source = titles.get(mid, ("(deleted)", "?"))
        entry = grouped.setdefault(mid, {
            "memory_id": mid, "title": title, "source": source, "chunks": []})
        entry["chunks"].append({
            "chunk_index": meta.get("chunk_index", 0),
            "distance": round(float(distance), 4),
            "text": meta.get("chunk_text", ""),
        })
    results = sorted(
        grouped.values(),
        key=lambda g: min(c["distance"] for c in g["chunks"]),
    )
    for g in results:
        g["chunks"] = sorted(g["chunks"], key=lambda c: c["distance"])[:top_k]
    return {"mode": "rag", "count": len(results), "results": results}


# ── Browser Extension ────────────────────────────────────────────────────

class InstallExtensionRequest(BaseModel):
    browser: str = "chrome"


@app.get("/api/extension/path")
def extension_path():
    """Return the path to the bundled extension folder for manual Chrome/Edge loading."""
    from smriti.paths import backend_dir
    ext_path = backend_dir().parent / "extension"
    if not ext_path.exists():
        # In frozen mode, extension is bundled alongside the exe
        ext_path = Path(sys.executable).resolve().parent / "extension"
    return {"path": str(ext_path), "exists": ext_path.exists()}


@app.post("/api/extension/install")
def extension_install(req: InstallExtensionRequest):
    """Open the extension install instructions page for the given browser."""
    import webbrowser
    if req.browser == "chrome":
        url = "chrome://extensions/"
    elif req.browser == "edge":
        url = "edge://extensions/"
    elif req.browser == "brave":
        url = "brave://extensions/"
    else:
        url = "chrome://extensions/"
    webbrowser.open(url)
    return {"ok": True, "url": url, "instructions": "Enable 'Developer mode', click 'Load unpacked', and select the extension folder."}


# ── First-run product setup ──────────────────────────────────────────────

class GroqKeyRequest(BaseModel):
    key: str


class ConfigureAgentsRequest(BaseModel):
    ids: List[str]


class RemoveAgentRequest(BaseModel):
    id: str


@app.post("/api/setup/groq-key")
def setup_groq_key(req: GroqKeyRequest):
    """Validate the key against Groq, then activate + persist it."""
    key = req.key.strip()
    if not key:
        raise HTTPException(status_code=400, detail="Key is empty")
    try:
        client = Groq(api_key=key)
        client.models.list()
    except Exception as exc:
        error_str = str(exc).lower()
        if "proxies" in error_str or "unexpected keyword argument" in error_str:
            # httpx version mismatch — key format looks valid, save it anyway
            apply_groq_key(key)
            return {"ok": True}
        if "rejected" in error_str or "invalid" in error_str or "401" in error_str or "403" in error_str:
            raise HTTPException(status_code=400, detail=f"Groq rejected this key: {exc}")
        raise HTTPException(status_code=400, detail=f"Groq validation error: {exc}")
    apply_groq_key(key)
    return {"ok": True}


@app.get("/api/setup/agents")
def setup_agents_list():
    from smriti import setup_service
    return {"agents": setup_service.list_agents()}


@app.post("/api/setup/agents")
def setup_agents_configure(req: ConfigureAgentsRequest):
    from smriti import setup_service
    return {"results": setup_service.configure_agents(req.ids)}


@app.post("/api/setup/agents/remove")
def setup_agents_remove(req: RemoveAgentRequest):
    from smriti import setup_service

    try:
        result = setup_service.remove_agent_config(req.id)
        return {"ok": True, "name": result["name"]}
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc).strip("'"))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to remove: {exc}")


class CompleteStepRequest(BaseModel):
    step: str


@app.get("/api/setup/status")
def setup_status():
    from smriti import setup_service
    return setup_service.get_setup_status()


@app.post("/api/setup/complete")
def setup_complete(req: CompleteStepRequest):
    from smriti import setup_service
    try:
        return setup_service.complete_setup_step(req.step)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/setup/dismiss")
def setup_dismiss(req: CompleteStepRequest):
    from smriti import setup_service
    try:
        return setup_service.dismiss_setup_step(req.step)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
