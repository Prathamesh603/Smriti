"""Embedding utilities — delegates to the configured embedding provider.

Backward-compatible: same public API (embed_text, embed_batch) as before.
"""
from typing import List

from smriti.embedding_provider import get_provider


_provider = None


def _get_provider():
    global _provider
    if _provider is None:
        _provider = get_provider()
    return _provider


def embed_text(text: str) -> List[float]:
    return _get_provider().embed(text)


def embed_batch(texts: List[str]) -> List[List[float]]:
    return _get_provider().embed_batch(texts)


def get_model():
    """Legacy compatibility — returns the provider instance."""
    return _get_provider()
