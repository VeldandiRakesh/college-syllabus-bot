"""Persistent ChromaDB vector store and document registry."""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_core.documents import Document

from app.config import get_settings
from app.rag.embeddings import SentenceTransformerEmbeddings, get_embedding_model
from app.schemas import DocumentInfo


@dataclass
class RetrievedChunk:
    content: str
    document_id: str
    filename: str
    page_number: int
    section: str
    chunk_index: int
    similarity_score: float


class ChromaVectorStore:
    """Manages persistent ChromaDB storage and uploaded document metadata."""

    def __init__(
        self,
        persist_dir: str,
        collection_name: str,
        embedding_model: SentenceTransformerEmbeddings,
    ):
        self.persist_path = Path(persist_dir)
        self.persist_path.mkdir(parents=True, exist_ok=True)
        self.registry_path = self.persist_path / "documents_registry.json"
        self._lock = Lock()
        self.embedding_model = embedding_model
        self.client = chromadb.PersistentClient(
            path=str(self.persist_path),
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self.collection = self.client.get_or_create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"},
        )
        if not self.registry_path.exists():
            self._write_registry({})

    def _read_registry(self) -> Dict[str, Dict[str, Any]]:
        if not self.registry_path.exists():
            return {}
        try:
            with open(self.registry_path, "r", encoding="utf-8") as f:
                data = json.load(f)
                return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _write_registry(self, data: Dict[str, Dict[str, Any]]) -> None:
        with open(self.registry_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    def add_document(self, doc_info: DocumentInfo, chunks: List[Document]) -> None:
        """Embed and store document chunks in ChromaDB and save metadata."""
        texts = [c.page_content for c in chunks]
        embeddings = self.embedding_model.embed_documents(texts)
        ids = [f"{doc_info.document_id}_chunk_{c.metadata['chunk_index']}" for c in chunks]
        metadatas = [c.metadata for c in chunks]

        self.collection.add(
            ids=ids,
            documents=texts,
            embeddings=embeddings,
            metadatas=metadatas,
        )

        with self._lock:
            registry = self._read_registry()
            registry[doc_info.document_id] = doc_info.model_dump()
            self._write_registry(registry)

    def list_documents(self) -> List[DocumentInfo]:
        """Return all uploaded documents sorted newest first."""
        with self._lock:
            registry = self._read_registry()
        docs = [DocumentInfo(**item) for item in registry.values()]
        docs.sort(key=lambda d: d.uploaded_at, reverse=True)
        return docs

    def get_document(self, document_id: str) -> Optional[DocumentInfo]:
        """Fetch a single document's metadata by ID."""
        with self._lock:
            registry = self._read_registry()
        item = registry.get(document_id)
        return DocumentInfo(**item) if item else None

    def delete_document(self, document_id: str) -> bool:
        """Delete a document's vectors from ChromaDB and remove its metadata."""
        with self._lock:
            registry = self._read_registry()
            if document_id not in registry:
                return False
            del registry[document_id]
            self._write_registry(registry)

        self.collection.delete(where={"document_id": document_id})
        return True

    def similarity_search(
        self,
        query: str,
        document_id: str,
        top_k: int = 6,
    ) -> List[RetrievedChunk]:
        """Retrieve top-k most similar chunks for a specific document."""
        query_embedding = self.embedding_model.embed_query(query)
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            where={"document_id": document_id},
            include=["documents", "metadatas", "distances"],
        )

        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]
        distances = results.get("distances", [[]])[0]

        chunks: List[RetrievedChunk] = []
        for text, meta, dist in zip(docs, metas, distances):
            # Chroma cosine distance = 1 - cosine_similarity
            similarity = max(0.0, min(1.0, 1.0 - float(dist)))
            chunks.append(
                RetrievedChunk(
                    content=text,
                    document_id=str(meta.get("document_id", document_id)),
                    filename=str(meta.get("filename", "")),
                    page_number=int(meta.get("page_number", 1)),
                    section=str(meta.get("section", "General")),
                    chunk_index=int(meta.get("chunk_index", 0)),
                    similarity_score=round(similarity, 4),
                )
            )
        return chunks

    def get_document_chunks_ordered(
        self,
        document_id: str,
        limit: int = 16,
    ) -> List[RetrievedChunk]:
        """Retrieve evenly distributed/ordered chunks for full-syllabus overview queries."""
        results = self.collection.get(
            where={"document_id": document_id},
            include=["documents", "metadatas"],
        )
        docs = results.get("documents", []) or []
        metas = results.get("metadatas", []) or []
        paired = list(zip(docs, metas))
        paired.sort(key=lambda pair: int(pair[1].get("chunk_index", 0)))

        if len(paired) > limit:
            step = len(paired) / limit
            paired = [paired[int(i * step)] for i in range(limit)]

        return [
            RetrievedChunk(
                content=text,
                document_id=str(meta.get("document_id", document_id)),
                filename=str(meta.get("filename", "")),
                page_number=int(meta.get("page_number", 1)),
                section=str(meta.get("section", "General")),
                chunk_index=int(meta.get("chunk_index", 0)),
                similarity_score=1.0,
            )
            for text, meta in paired
        ]

    def is_ready(self) -> bool:
        try:
            self.client.heartbeat()
            return True
        except Exception:
            return False


@lru_cache
def get_vector_store() -> ChromaVectorStore:
    """Return cached ChromaVectorStore instance."""
    settings = get_settings()
    return ChromaVectorStore(
        persist_dir=settings.chroma_db_dir,
        collection_name=settings.chroma_collection_name,
        embedding_model=get_embedding_model(),
    )
