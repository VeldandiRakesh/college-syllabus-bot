"""Document upload, listing, and deletion routes."""

from typing import Optional
from fastapi import APIRouter, File, Form, UploadFile, status

from app.schemas import DeleteDocumentResponse, DocumentsListResponse, UploadResponse
from app.services.document_service import DocumentService

router = APIRouter(tags=["Documents"])


@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_syllabus(
    file: UploadFile = File(...),
    replace_document_id: Optional[str] = Form(default=None),
) -> UploadResponse:
    """Upload a college syllabus PDF, extract text, chunk, embed, and store in ChromaDB."""
    service = DocumentService()
    doc_info = await service.process_upload(file)

    if replace_document_id and replace_document_id != doc_info.document_id:
        try:
            service.delete_document(replace_document_id)
        except Exception:
            # New syllabus is already processed; ignore if old ID was already removed
            pass

    return UploadResponse(
        status="success",
        message=f"Successfully processed '{doc_info.filename}' ({doc_info.chunk_count} chunks indexed).",
        document=doc_info,
    )


@router.get("/documents", response_model=DocumentsListResponse)
async def list_documents() -> DocumentsListResponse:
    """List all uploaded syllabus documents and metadata."""
    service = DocumentService()
    docs = service.list_documents()
    return DocumentsListResponse(documents=docs, total=len(docs))


@router.delete("/documents/{document_id}", response_model=DeleteDocumentResponse)
async def delete_document(document_id: str) -> DeleteDocumentResponse:
    """Delete an uploaded syllabus document and all its vector embeddings."""
    service = DocumentService()
    filename = service.delete_document(document_id)
    return DeleteDocumentResponse(
        status="success",
        message=f"Deleted '{filename}' and its vector embeddings.",
        document_id=document_id,
    )
