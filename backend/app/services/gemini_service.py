"""Google Gemini API integration (Interactions API) for grounded RAG answer generation."""

from typing import Any, List

from google import genai
from google.genai import errors as genai_errors

from app.config import get_settings
from app.schemas import ChatHistoryMessage


class GeminiServiceError(Exception):
    """Raised when Gemini API cannot be called or fails."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


SYSTEM_INSTRUCTION = """You are College Syllabus Bot, a helpful, accurate academic assistant for college students.

STRICT GROUNDING RULES:
1. Answer ONLY using the provided "SYLLABUS CONTEXT" excerpts from the student's uploaded PDF.
2. Do NOT use outside knowledge, assumptions, or general textbook knowledge to fill in missing syllabus details.
3. If the answer is NOT present in the provided syllabus context, clearly respond with:
   "This information was not found in the uploaded syllabus."
   You may briefly mention what sections/units were found in the retrieved context if helpful, without inventing any missing content.
4. Always cite the page number(s) and unit/section name(s) from the context when answering (for example: "Page 2, Unit 3").
5. Explain concepts in clear, easy-to-understand English tailored for college students. Use structured bullet points or numbered lists when listing topics or summarizing units.
6. If the student asks a follow-up question, use the recent conversation history together with the retrieved syllabus context, while still staying strictly grounded in the syllabus.
"""


def _extract_interaction_text(interaction: Any) -> str:
    """Extract generated text from a Gemini Interactions API response."""
    output_text = (getattr(interaction, "output_text", None) or "").strip()
    if output_text:
        return output_text

    outputs = getattr(interaction, "outputs", None) or []
    text_parts: List[str] = []
    for item in outputs:
        text_val = getattr(item, "text", None)
        if isinstance(text_val, str) and text_val.strip():
            text_parts.append(text_val.strip())
    return "\n".join(text_parts).strip()


def _map_api_error(exc: genai_errors.APIError, model_name: str) -> GeminiServiceError:
    """Convert google-genai APIError into a clear, actionable GeminiServiceError."""
    code = getattr(exc, "code", None)
    msg = str(exc)

    if code in (401, 403) or "API_KEY_INVALID" in msg:
        return GeminiServiceError(
            "The configured GEMINI_API_KEY was rejected by Google Gemini API. "
            "Please verify your API key in backend/.env.",
            status_code=401,
        )
    if code == 404 or "NOT_FOUND" in msg:
        return GeminiServiceError(
            f"The configured Gemini model '{model_name}' is not available (404 NOT_FOUND). "
            "Verify GEMINI_MODEL in backend/.env (recommended: gemini-3.5-flash-lite).",
            status_code=502,
        )
    if code == 429 or "RESOURCE_EXHAUSTED" in msg:
        return GeminiServiceError(
            "Gemini API rate limit or quota exceeded. Please wait a moment and try again.",
            status_code=429,
        )
    if code == 503 or "UNAVAILABLE" in msg:
        return GeminiServiceError(
            f"Gemini model '{model_name}' is temporarily experiencing high demand. "
            "Please retry in a few seconds.",
            status_code=503,
        )
    return GeminiServiceError(
        f"Gemini API request failed: {msg}",
        status_code=502,
    )


def generate_grounded_answer(
    question: str,
    context_text: str,
    filename: str,
    units_detected: List[str],
    history: List[ChatHistoryMessage],
) -> str:
    """Call Google Gemini Interactions API to generate a strictly grounded syllabus response."""
    settings = get_settings()
    if not settings.has_valid_gemini_key:
        raise GeminiServiceError(
            "GEMINI_API_KEY is not configured. Please add your Google Gemini API key "
            "to backend/.env (see backend/.env.example) and restart the backend server.",
            status_code=503,
        )

    client = genai.Client(api_key=settings.gemini_api_key.strip())

    history_block = ""
    if history:
        recent = history[-6:]
        lines = [
            f"{'Student' if msg.role == 'user' else 'Assistant'}: {msg.content.strip()}"
            for msg in recent
            if msg.content.strip()
        ]
        if lines:
            history_block = "RECENT CONVERSATION:\n" + "\n".join(lines) + "\n\n"

    units_summary = ", ".join(units_detected) if units_detected else "Not explicitly labeled"
    prompt = (
        f"UPLOADED SYLLABUS FILE: {filename}\n"
        f"DETECTED UNITS/MODULES IN DOCUMENT: {units_summary}\n\n"
        f"{history_block}"
        f"SYLLABUS CONTEXT:\n{context_text}\n\n"
        f"STUDENT QUESTION: {question}\n\n"
        "Provide a clear, accurate, syllabus-grounded answer with page/section references:"
    )

    model_name = (settings.gemini_model or "gemini-3.5-flash-lite").strip()

    try:
        interaction = client.interactions.create(
            model=model_name,
            system_instruction=SYSTEM_INSTRUCTION,
            input=prompt,
            generation_config={
                "max_output_tokens": 1500,
            },
        )
    except genai_errors.APIError as exc:
        raise _map_api_error(exc, model_name) from exc
    except Exception as exc:
        raise GeminiServiceError(
            f"Unexpected error communicating with Gemini API: {str(exc)}",
            status_code=502,
        ) from exc

    text = _extract_interaction_text(interaction)
    if not text:
        raise GeminiServiceError(
            "Gemini API returned an empty response. Please try rephrasing your question.",
            status_code=502,
        )
    return text
