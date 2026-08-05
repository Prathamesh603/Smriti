"""Text chunking using LangChain RecursiveCharacterTextSplitter."""
from langchain_text_splitters import RecursiveCharacterTextSplitter
from typing import List, Dict


def chunk_text(text: str, chunk_size: int = 800, chunk_overlap: int = 200) -> List[Dict]:
    """Split text into overlapping chunks using LangChain's RecursiveCharacterTextSplitter.
    
    Splits by: newlines, paragraphs, sentences, characters (fallback).
    
    Args:
        text: Full text content
        chunk_size: Target chunk size in characters
        chunk_overlap: Overlap between chunks in characters
        
    Returns:
        List of dicts with 'chunk_index', 'text', 'start_pos', 'end_pos'
    """
    if not text or len(text) <= chunk_size:
        return [{
            "chunk_index": 0,
            "text": text or "",
            "start_pos": 0,
            "end_pos": len(text) if text else 0
        }]
    
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        length_function=len,
        separators=[
            "\n\n",      # paragraphs
            "\n",        # lines
            ". ",        # sentences
            " ",         # words
            "",          # characters (fallback)
        ],
        keep_separator=True,
    )
    
    raw_chunks = splitter.split_text(text)
    
    chunks = []
    start = 0
    for i, chunk in enumerate(raw_chunks):
        end = start + len(chunk)
        chunks.append({
            "chunk_index": i,
            "text": chunk,
            "start_pos": start,
            "end_pos": end
        })
        start = end - chunk_overlap
    
    return chunks
