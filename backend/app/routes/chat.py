"""Chat endpoint for RAG-based syllabus Q&A."""

from fastapi import APIRouter

from app.schemas import ChatRequest, ChatResponse
from app.services.chat_service import ChatService

router = APIRouter(tags=["Chat"])


@router.post("/chat", response_model=ChatResponse)
async def chat_with_syllabus(payload: ChatRequest) -> ChatResponse:
    """Answer a student's question grounded strictly in the uploaded syllabus PDF."""
    service = ChatService()
    return service.answer_question(payload)
