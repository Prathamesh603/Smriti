"""GET/POST /api/embedding/* — embedding provider configuration."""
import json
import os

from fastapi import APIRouter, HTTPException

from smriti.api.models import (
    EmbeddingConfigRequest,
    EmbeddingInstallLocalRequest,
    EmbeddingPullModelRequest,
    EmbeddingValidateRequest,
)
from smriti.api.summarizer import BASE_DIR

router = APIRouter()


@router.get("/api/embedding/status")
def embedding_status():
    """Return current embedding provider status."""
    from smriti.embedding_provider import (
        create_provider,
        _load_provider_config,
        _get_provider_name,
        get_provider_by_id,
        describe_providers,
    )
    from smriti.paths import is_frozen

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
        error = str(e)

    return {
        "provider": provider_name,
        "model": embedding.get("model", ""),
        "dimension": info.dimension if info else embedding.get("dimension", 0),
        "semantic_search_enabled": provider_name != "none",
        "working": working,
        "error": error,
        "provider_info": info.to_dict() if info else None,
        "providers": describe_providers(),
        "frozen": is_frozen(),
        # Which engine is serving: the installed sidecar (frozen) or a dev
        # `uvicorn` checkout. The Tauri shell reuses any live engine on the
        # port, so the UI must show this — dev/prod mix-ups look like bugs.
        "engine": {"frozen": is_frozen(), "dir": _engine_dir()},
    }


def _engine_dir() -> str:
    try:
        from smriti.paths import backend_dir
        return str(backend_dir().resolve())
    except Exception:
        return ""


@router.post("/api/embedding/config")
def embedding_config(req: EmbeddingConfigRequest):
    """Switch embedding provider and save configuration."""
    from smriti.embedding_provider import get_provider_by_id, _get_provider_api_key, create_provider

    # Normalize provider name
    provider_id = req.provider.lower() if req.provider else "none"
    if provider_id == "skip":
        provider_id = "none"

    info = get_provider_by_id(provider_id)
    if not info:
        raise HTTPException(status_code=400, detail=f"Unknown provider: {req.provider}")

    api_key = req.api_key or _get_provider_api_key(provider_id)

    # Reject options that cannot work here before burning a validation call.
    from smriti.embedding_provider import describe_providers
    for _p in describe_providers():
        if _p["id"] == provider_id and not _p.get("available", True):
            raise HTTPException(
                status_code=400,
                detail=_p.get("unavailable_reason") or f"{info.name} is not available.",
            )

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

    return {
        "ok": True,
        "provider": provider_id,
        "model": info.name,
        "dimension": info.dimension,
    }


@router.post("/api/embedding/validate")
def embedding_validate(req: EmbeddingValidateRequest):
    """Test embedding provider configuration without saving."""
    try:
        from smriti.embedding_provider import create_provider
        provider = create_provider(req.provider, api_key=req.api_key, api_url=req.api_url)
        # Call embed() directly so the real API error (not just False) reaches the UI.
        provider.embed("validation test")
        return {"ok": True}
    except Exception as e:
        return {"ok": False, "error": str(e)}


@router.post("/api/embedding/ollama-pull")
def embedding_ollama_pull(req: EmbeddingPullModelRequest):
    """Pull a model via Ollama API."""
    try:
        from smriti.embedding_provider import OllamaProvider
        message = OllamaProvider.pull_model(req.model, req.api_url)
        return {"ok": True, "message": message}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to pull model: {str(e)}")


@router.post("/api/embedding/install-local")
def embedding_install_local(req: EmbeddingInstallLocalRequest):
    """Install torch and sentence-transformers for local embedding."""
    from smriti.paths import is_frozen as _is_frozen
    if _is_frozen():
        raise HTTPException(
            status_code=400,
            detail="Not available in the installed app — it has no Python. "
                   "Local embeddings need the full build; use Gemini or Cohere instead.",
        )
    try:
        import subprocess
        result = subprocess.run(
            ["pip", "install", "torch", "sentence-transformers"],
            capture_output=True,
            text=True,
            timeout=600,
        )
        if result.returncode != 0:
            raise RuntimeError(result.stderr)
        return {"ok": True, "message": "Installed successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Installation failed: {str(e)}")
