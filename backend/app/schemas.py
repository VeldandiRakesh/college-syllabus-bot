"""Pydantic schemas for request and response payloads."""

from typing import List, Optional
from pydantic import BaseModel, Field


class DocumentInfo(BaseModel):
    document_id: str
    filename: str
    file_size_bytes: int
    page_count: int
    chunk_count: int
    uploaded_at: str
    units_detected: List[str] = Field(default_factory=list)
    preview_text: str = ""


class UploadResponse(BaseModel):
    status: str
    message: str
    document: DocumentInfo


class DocumentsListResponse(BaseModel):
    documents: List[DocumentInfo]
    total: int


class DeleteDocumentResponse(BaseModel):
    status: str
    message: str
    document_id: str


class ChatHistoryMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    document_id: Optional[str] = None
    history: List[ChatHistoryMessage] = Field(default_factory=list)
    top_k: int = Field(default=6, ge=1, le=15)


class SourceReference(BaseModel):
    document_id: str
    filename: str
    page_number: int
    section: str
    chunk_index: int
    similarity_score: float
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    document_id: str
    filename: str
    found_in_syllabus: bool
    sources: List[SourceReference] = Field(default_factory=list)


class HealthResponse(BaseModel):
    status: str
    service: str
    vector_db_ready: bool
    documents_count: int
    gemini_configured: bool
    embedding_model: str
