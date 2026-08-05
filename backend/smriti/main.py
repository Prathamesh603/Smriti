"""Smriti - Unified Backend with Groq Summary"""
import os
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

load_dotenv()

BASE_DIR = Path(__file__).parent.parent
CONFIG_PATH = BASE_DIR / "config.json"

app = FastAPI(title="Smriti", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:1420", "http://localhost", "chrome-extension://*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None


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
            model=os.getenv("SUMMARY_MODEL", "llama-3.3-70b-versatile"),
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
    
    summary_data = _generate_summary_with_groq(req.url, req.title, content, source)
    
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
            rag.add_chunks(memory_id, source, chunks)
            indexed = True
        except Exception as exc:
            print(f"Embedding skipped for {memory_id}: {exc}")
    
    return {
        "id": memory_id,
        "source": source,
        "status": "stored",
        "summary": memory["summary"],
        "tags": memory["tags"],
        "indexed": indexed
    }


@app.post("/api/search")
def search_memories(req: SearchRequest):
    from smriti.database import Database
    db = Database()
    if os.getenv("SMRITI_SEMANTIC_SEARCH", "0") == "1":
        try:
            from smriti.faiss_manager import FAISSManager
            from smriti.hybrid_search import HybridSearch
            results = HybridSearch(db, FAISSManager()).search(
                req.query, req.source, req.time_filter, req.top_k,
                req.start_time, req.end_time, req.tags
            )
            search_mode = "hybrid"
        except Exception as exc:
            print(f"Semantic search unavailable; using keyword search: {exc}")
            results = db.search_memories(
                req.query, req.source, req.time_filter, req.top_k,
                req.start_time, req.end_time, req.tags
            )
            search_mode = "keyword"
    else:
        results = db.search_memories(
            req.query, req.source, req.time_filter, req.top_k,
            req.start_time, req.end_time, req.tags
        )
        search_mode = "keyword"
    return {"results": [_memory_preview(item) for item in results], "count": len(results), "search_mode": search_mode}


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
    from smriti.faiss_manager import FAISSManager
    
    db = Database()
    faiss = FAISSManager()
    
    if not db.delete_memory(memory_id):
        raise HTTPException(status_code=404, detail="Memory not found")
    faiss.remove(memory_id)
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
