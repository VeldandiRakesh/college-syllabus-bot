"""Document upload, processing, listing, and deletion service."""

from datetime import datetime, timezone
from pathlib import Path
from typing import List
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.config import get_settings
from app.database.chroma_store import get_vector_store
from app.rag.pdf_processor import extract_and_chunk_pdf
from app.schemas import DocumentInfo
from app.utils.file_validator import validate_pdf_upload


class DocumentService:
    """Handles syllabus PDF ingestion into ChromaDB and document management."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self.uploads_dir = Path(self.settings.uploads_dir)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        self.vector_store = get_vector_store()

    async def process_upload(self, file: UploadFile) -> DocumentInfo:
        """Validate, save, extract, chunk, embed, and persist a syllabus PDF."""
        safe_name, content = await validate_pdf_upload(
            file=file,
            max_size_bytes=self.settings.max_file_size_bytes,
        )

        document_id = str(uuid4())
        saved_path = self.uploads_dir / f"{document_id}_{safe_name}"
        saved_path.write_bytes(content)

        try:
            processed = extract_and_chunk_pdf(
                pdf_path=saved_path,
                document_id=document_id,
                filename=safe_name,
                chunk_size=self.settings.chunk_size,
                chunk_overlap=self.settings.chunk_overlap,
            )

            doc_info = DocumentInfo(
                document_id=document_id,
                filename=safe_name,
                file_size_bytes=len(content),
                page_count=processed.page_count,
                chunk_count=len(processed.chunks),
                uploaded_at=datetime.now(timezone.utc).isoformat(),
                units_detected=processed.units_detected,
                preview_text=processed.preview_text,
            )

            self.vector_store.add_document(doc_info=doc_info, chunks=processed.chunks)
            return doc_info
        except ValueError as exc:
            if saved_path.exists():
                saved_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc
        except Exception as exc:
            if saved_path.exists():
                saved_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to process syllabus PDF: {str(exc)}",
            ) from exc

    def list_documents(self) -> List[DocumentInfo]:
        return self.vector_store.list_documents()

    def get_document(self, document_id: str) -> DocumentInfo:
        doc = self.vector_store.get_document(document_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Document '{document_id}' was not found.",
            )
        return doc

    def delete_document(self, document_id: str) -> str:
        doc = self.get_document(document_id)
        deleted = self.vector_store.delete_document(document_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Document '{document_id}' was not found.",
            )

        # Clean up saved PDF file if present
        saved_path = self.uploads_dir / f"{document_id}_{doc.filename}"
        saved_path.unlink(missing_ok=True)
        return doc.filename
