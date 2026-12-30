"""FastAPI application entrypoint for College Syllabus Bot."""

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database.chroma_store import get_vector_store
from app.routes import chat, documents, health

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("college_syllabus_bot")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize vector store and embedding model at startup."""
    settings = get_settings()
    logger.info("Initializing ChromaDB and embedding model (%s)...", settings.embedding_model)
    get_vector_store()
    logger.info("College Syllabus Bot backend is ready.")
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="College Syllabus Bot API",
        description="AI-powered College Syllabus Q&A Chatbot using RAG (PyPDF, LangChain, Sentence Transformers, ChromaDB, Gemini).",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_request: Request, exc: RequestValidationError):
        errors = [
            f"{'.'.join(str(loc) for loc in err.get('loc', []))}: {err.get('msg')}"
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"detail": "Validation error: " + "; ".join(errors)},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception):
        logger.exception("Unhandled server error: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected internal server error occurred."},
        )

    app.include_router(health.router)
    app.include_router(documents.router)
    app.include_router(chat.router)

    @app.get("/", tags=["Root"])
    async def root():
        return {
            "service": "College Syllabus Bot API",
            "docs": "/docs",
            "health": "/health",
        }

    return app


app = create_app()
