"""Chat orchestration service."""

from fastapi import HTTPException, status

from app.database.chroma_store import get_vector_store
from app.rag.pipeline import run_rag_pipeline
from app.schemas import ChatRequest, ChatResponse
from app.services.gemini_service import GeminiServiceError


class ChatService:
    """Handles student syllabus questions via the RAG pipeline."""

    def __init__(self) -> None:
        self.vector_store = get_vector_store()

    def answer_question(self, payload: ChatRequest) -> ChatResponse:
        question = payload.question.strip()
        if not question:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question cannot be empty.",
            )

        documents = self.vector_store.list_documents()
        if not documents:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No syllabus PDF has been uploaded yet. Please upload a syllabus PDF first.",
            )

        if payload.document_id:
            target_doc = self.vector_store.get_document(payload.document_id)
            if not target_doc:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Selected syllabus document '{payload.document_id}' was not found.",
                )
        else:
            # Default to the most recently uploaded syllabus
            target_doc = documents[0]

        try:
            answer, found_in_syllabus, sources = run_rag_pipeline(
                vector_store=self.vector_store,
                document=target_doc,
                question=question,
                history=payload.history,
                top_k=payload.top_k,
            )
        except GeminiServiceError as exc:
            raise HTTPException(
                status_code=exc.status_code,
                detail=exc.message,
            ) from exc

        return ChatResponse(
            answer=answer,
            document_id=target_doc.document_id,
            filename=target_doc.filename,
            found_in_syllabus=found_in_syllabus,
            sources=sources,
        )
