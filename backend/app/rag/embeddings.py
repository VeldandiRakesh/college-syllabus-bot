"""Sentence Transformers embedding service."""

from functools import lru_cache
from typing import List
from langchain_core.embeddings import Embeddings
from sentence_transformers import SentenceTransformer

from app.config import get_settings


class SentenceTransformerEmbeddings(Embeddings):
    """LangChain-compatible embedding wrapper using Sentence Transformers."""

    def __init__(self, model_name: str):
        self.model_name = model_name
        try:
            # Prefer cached weights first so startup is instant and works offline
            self.model = SentenceTransformer(model_name, local_files_only=True)
        except Exception:
            self.model = SentenceTransformer(model_name)

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []
        vectors = self.model.encode(
            texts,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return vectors.tolist()

    def embed_query(self, text: str) -> List[float]:
        vector = self.model.encode(
            text,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        return vector.tolist()


@lru_cache
def get_embedding_model() -> SentenceTransformerEmbeddings:
    """Load and cache the Sentence Transformer model once."""
    settings = get_settings()
    return SentenceTransformerEmbeddings(settings.embedding_model)
