"""Syllabus chunk retriever using ChromaDB similarity search."""

import re
from typing import Dict, List

from app.database.chroma_store import ChromaVectorStore, RetrievedChunk


BROAD_QUERY_PATTERNS = (
    "summarize",
    "summary",
    "overview",
    "complete syllabus",
    "entire syllabus",
    "whole syllabus",
    "full syllabus",
    "how many units",
    "total units",
    "number of units",
    "list all units",
    "all units",
    "course structure",
    "course outline",
)

ORDINAL_UNIT_MAP = {
    "first unit": "Unit 1 Unit I",
    "1st unit": "Unit 1 Unit I",
    "second unit": "Unit 2 Unit II",
    "2nd unit": "Unit 2 Unit II",
    "third unit": "Unit 3 Unit III",
    "3rd unit": "Unit 3 Unit III",
    "fourth unit": "Unit 4 Unit IV",
    "4th unit": "Unit 4 Unit IV",
    "fifth unit": "Unit 5 Unit V",
    "5th unit": "Unit 5 Unit V",
    "sixth unit": "Unit 6 Unit VI",
    "6th unit": "Unit 6 Unit VI",
}


def _expand_query_for_retrieval(query: str) -> str:
    """Normalize ordinal unit references (e.g., 'first unit') to aid vector matching."""
    lowered = query.lower()
    additions: List[str] = []
    for phrase, expansion in ORDINAL_UNIT_MAP.items():
        if phrase in lowered:
            additions.append(expansion)
    # Also expand Roman/Arabic unit numbers (e.g. 'unit 3' -> 'unit 3 unit iii')
    roman_map = {"1": "I", "2": "II", "3": "III", "4": "IV", "5": "V", "6": "VI"}
    for match in re.finditer(r"\bunit\s*[-:]?\s*(\d+)\b", lowered):
        num = match.group(1)
        if num in roman_map:
            additions.append(f"Unit {roman_map[num]}")
    if additions:
        return f"{query} {' '.join(additions)}"
    return query


def is_broad_syllabus_query(query: str) -> bool:
    """Return True if the question asks about the entire syllabus or total unit count."""
    lowered = query.lower()
    return any(pattern in lowered for pattern in BROAD_QUERY_PATTERNS)


def retrieve_relevant_chunks(
    vector_store: ChromaVectorStore,
    query: str,
    document_id: str,
    top_k: int = 6,
) -> List[RetrievedChunk]:
    """Retrieve the most relevant chunks from ChromaDB for the given question."""
    expanded_query = _expand_query_for_retrieval(query)
    similar_chunks = vector_store.similarity_search(
        query=expanded_query,
        document_id=document_id,
        top_k=top_k,
    )

    if not is_broad_syllabus_query(query):
        return similar_chunks

    # For full-syllabus summaries or unit counts, blend similarity hits with ordered coverage
    ordered_chunks = vector_store.get_document_chunks_ordered(
        document_id=document_id,
        limit=14,
    )
    merged: Dict[int, RetrievedChunk] = {}
    for chunk in ordered_chunks:
        merged[chunk.chunk_index] = chunk
    for chunk in similar_chunks:
        if chunk.chunk_index in merged:
            merged[chunk.chunk_index].similarity_score = chunk.similarity_score
        else:
            merged[chunk.chunk_index] = chunk

    return sorted(merged.values(), key=lambda c: c.chunk_index)
