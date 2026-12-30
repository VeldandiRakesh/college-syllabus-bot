"""End-to-end RAG orchestration pipeline."""

from typing import List, Tuple

from app.database.chroma_store import ChromaVectorStore, RetrievedChunk
from app.rag.retriever import is_broad_syllabus_query, retrieve_relevant_chunks
from app.schemas import ChatHistoryMessage, DocumentInfo, SourceReference
from app.services.gemini_service import generate_grounded_answer


NOT_FOUND_PHRASES = (
    "not found in the uploaded syllabus",
    "not found in the syllabus",
    "does not contain information",
    "not mentioned in the uploaded syllabus",
    "not mentioned in the syllabus",
    "no information about",
)


def _format_context(chunks: List[RetrievedChunk]) -> str:
    blocks: List[str] = []
    for idx, chunk in enumerate(chunks, start=1):
        blocks.append(
            f"[Excerpt {idx} | Page {chunk.page_number} | Section: {chunk.section} | "
            f"Relevance: {chunk.similarity_score:.2f}]\n{chunk.content}"
        )
    return "\n\n---\n\n".join(blocks)


def _build_sources(chunks: List[RetrievedChunk], max_sources: int = 5) -> List[SourceReference]:
    sources: List[SourceReference] = []
    for chunk in chunks[:max_sources]:
        excerpt = chunk.content.replace("\n", " ").strip()
        if len(excerpt) > 220:
            excerpt = excerpt[:220].rstrip() + "..."
        sources.append(
            SourceReference(
                document_id=chunk.document_id,
                filename=chunk.filename,
                page_number=chunk.page_number,
                section=chunk.section,
                chunk_index=chunk.chunk_index,
                similarity_score=chunk.similarity_score,
                excerpt=excerpt,
            )
        )
    return sources


def run_rag_pipeline(
    vector_store: ChromaVectorStore,
    document: DocumentInfo,
    question: str,
    history: List[ChatHistoryMessage],
    top_k: int = 6,
) -> Tuple[str, bool, List[SourceReference]]:
    """Retrieve relevant chunks from ChromaDB and generate a grounded Gemini answer."""
    chunks = retrieve_relevant_chunks(
        vector_store=vector_store,
        query=question,
        document_id=document.document_id,
        top_k=top_k,
    )

    if not chunks:
        return (
            "This information was not found in the uploaded syllabus.",
            False,
            [],
        )

    context_text = _format_context(chunks)
    answer = generate_grounded_answer(
        question=question,
        context_text=context_text,
        filename=document.filename,
        units_detected=document.units_detected,
        history=history,
    )

    answer_lower = answer.lower()
    not_found = any(phrase in answer_lower for phrase in NOT_FOUND_PHRASES)

    # Filter out low-similarity sources when the answer wasn't found in the syllabus
    if not_found:
        return answer, False, []

    broad = is_broad_syllabus_query(question)
    relevant_chunks = (
        chunks
        if broad
        else [c for c in chunks if c.similarity_score >= 0.2] or chunks[:2]
    )
    sources = _build_sources(relevant_chunks, max_sources=5)
    return answer, True, sources
