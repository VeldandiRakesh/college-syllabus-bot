"""PDF text extraction and LangChain chunking."""

import re
from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader


UNIT_PATTERN = re.compile(
    r"(?im)^(?:\s*(?:unit|module|chapter|section)\s*[-–:]?\s*(?:[ivxlcdm]+|\d+)(?:\s*[:\-–].*)?)$"
)
INLINE_UNIT_PATTERN = re.compile(
    r"(?i)\b(unit|module)\s*[-–:]?\s*([ivxlcdm]+|\d+)\b"
)


@dataclass
class ProcessedPDF:
    chunks: List[Document]
    page_count: int
    units_detected: List[str]
    preview_text: str


def _normalize_whitespace(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _detect_units(text: str) -> List[str]:
    """Detect distinct unit/module labels in syllabus text."""
    seen = {}
    for match in INLINE_UNIT_PATTERN.finditer(text):
        label = f"{match.group(1).title()} {match.group(2).upper()}"
        key = label.lower()
        if key not in seen:
            seen[key] = label
    return list(seen.values())


def _infer_section_for_chunk(chunk_text: str, fallback_section: str) -> str:
    """Determine the most relevant unit/section heading for a chunk."""
    for line in chunk_text.splitlines():
        stripped = line.strip()
        if UNIT_PATTERN.match(stripped):
            return stripped[:80]
    inline = INLINE_UNIT_PATTERN.search(chunk_text)
    if inline:
        return f"{inline.group(1).title()} {inline.group(2).upper()}"
    return fallback_section


def extract_and_chunk_pdf(
    pdf_path: Path,
    document_id: str,
    filename: str,
    chunk_size: int = 900,
    chunk_overlap: int = 180,
) -> ProcessedPDF:
    """Extract text page by page using PyPDF and split with LangChain."""
    reader = PdfReader(str(pdf_path))
    page_count = len(reader.pages)
    if page_count == 0:
        raise ValueError("The uploaded PDF contains zero pages.")

    page_docs: List[Tuple[int, str]] = []
    all_text_parts: List[str] = []

    for idx, page in enumerate(reader.pages, start=1):
        raw_text = page.extract_text() or ""
        cleaned = _normalize_whitespace(raw_text)
        if cleaned:
            page_docs.append((idx, cleaned))
            all_text_parts.append(cleaned)

    if not page_docs:
        raise ValueError(
            "Could not extract readable text from this PDF. "
            "It may be a scanned image-only PDF without embedded text."
        )

    full_text = "\n\n".join(all_text_parts)
    units_detected = _detect_units(full_text)
    preview_text = full_text[:320].replace("\n", " ").strip()
    if len(full_text) > 320:
        preview_text += "..."

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks: List[Document] = []
    chunk_index = 0
    current_section = "General / Overview"

    for page_num, page_text in page_docs:
        split_texts = splitter.split_text(page_text)
        for text_piece in split_texts:
            piece = text_piece.strip()
            if not piece:
                continue
            current_section = _infer_section_for_chunk(piece, current_section)
            chunks.append(
                Document(
                    page_content=piece,
                    metadata={
                        "document_id": document_id,
                        "filename": filename,
                        "page_number": page_num,
                        "section": current_section,
                        "chunk_index": chunk_index,
                    },
                )
            )
            chunk_index += 1

    if not chunks:
        raise ValueError("No text chunks could be created from the uploaded PDF.")

    return ProcessedPDF(
        chunks=chunks,
        page_count=page_count,
        units_detected=units_detected,
        preview_text=preview_text,
    )
