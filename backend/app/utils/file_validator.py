"""File upload validation utilities."""

import re
from pathlib import Path
from fastapi import HTTPException, UploadFile, status


ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/x-pdf",
    "application/octet-stream",  # some browsers/clients send this for PDFs
}


def sanitize_filename(filename: str) -> str:
    """Return a safe filename keeping alphanumeric, dots, dashes, underscores, and spaces."""
    name = Path(filename or "syllabus.pdf").name
    cleaned = re.sub(r"[^A-Za-z0-9._\- ]+", "_", name).strip()
    return cleaned or "syllabus.pdf"


async def validate_pdf_upload(file: UploadFile, max_size_bytes: int) -> tuple[str, bytes]:
    """Validate uploaded PDF extension, content-type, magic header, and size limit."""
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file provided. Please select a PDF file to upload.",
        )

    safe_name = sanitize_filename(file.filename)
    if not safe_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only PDF (.pdf) files are supported.",
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported media type '{file.content_type}'. Please upload a valid PDF file.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded PDF file is empty.",
        )

    if len(content) > max_size_bytes:
        max_mb = max_size_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {max_mb} MB.",
        )

    # Verify PDF magic bytes (%PDF-) within the first 1024 bytes
    if b"%PDF-" not in content[:1024]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF content. The file does not appear to be a valid PDF document.",
        )

    return safe_name, content
