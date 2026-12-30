"""Health check route."""

from fastapi import APIRouter

from app.config import get_settings
from app.database.chroma_store import get_vector_store
from app.schemas import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Return service health, ChromaDB readiness, and Gemini configuration status."""
    settings = get_settings()
    store = get_vector_store()
    docs = store.list_documents()
    return HealthResponse(
        status="healthy",
        service="College Syllabus Bot API",
        vector_db_ready=store.is_ready(),
        documents_count=len(docs),
        gemini_configured=settings.has_valid_gemini_key,
        embedding_model=settings.embedding_model,
    )
