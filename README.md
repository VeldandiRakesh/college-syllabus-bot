# College Syllabus Bot

An AI-powered **College Syllabus Chatbot** built with **Retrieval-Augmented Generation (RAG)**, FastAPI, LangChain, Sentence Transformers, ChromaDB, Google Gemini API, and React + Vite + Tailwind CSS.

Students can upload their semester syllabus PDF and ask natural-language questions (such as unit topics, simple-English explanations, total unit counts, exam-important topics, or full syllabus summaries) and receive **strictly grounded answers** with page and section citations.

---

## Features

- **PDF Syllabus Upload & Management**:
  - Drag-and-drop or file-picker upload with `.pdf` extension, MIME type, `%PDF-` magic-byte, and file size (15 MB) validation.
  - Supports uploading multiple syllabi, switching active syllabus, replacing an existing syllabus, and deleting documents (including their ChromaDB vectors).
- **Real RAG Pipeline**:
  - Page-by-page PDF text extraction with `PyPDF` (preserving page numbers and detecting Unit/Module headings).
  - Overlapping semantic chunking using LangChain's `RecursiveCharacterTextSplitter`.
  - Dense embeddings generated locally via Sentence Transformers (`all-MiniLM-L6-v2`).
  - Persistent vector storage and cosine similarity search using `ChromaDB`.
  - Grounded answer generation via **Google Gemini API** (`google-genai` Interactions API).
- **Strict Anti-Hallucination & Source Citations**:
  - Answers only from retrieved syllabus chunks; explicitly informs the student when information is not found in the uploaded syllabus.
  - Displays expandable source references with page number, detected unit/section, similarity match percentage, and excerpt.
- **Modern Responsive Dashboard**:
  - Clean blue-and-white React + Tailwind CSS interface with mobile drawer navigation.
  - 5 views: **Dashboard**, **Upload Syllabus**, **AI Chat**, **Chat History**, and **About Project**.
  - Suggested syllabus questions, ChatGPT-style message bubbles, loading animation, copy answer button, clear chat, and session history search.

---

## Technology Stack

### Frontend
- **React.js** (with **Vite**)
- **Tailwind CSS**
- **Axios**
- **Lucide React** icons

### Backend & AI
- **Python 3.12+** & **FastAPI** + **Uvicorn**
- **Google Gemini API** (`google-genai`)
- **LangChain** (`langchain`, `langchain-text-splitters`, `langchain-core`)
- **Sentence Transformers** (`all-MiniLM-L6-v2`)
- **ChromaDB** (persistent local vector store)
- **PyPDF**

---

## Architecture

```text
+-----------------------+       HTTP / JSON (Axios)       +-----------------------------+
|   React + Vite UI     | <-----------------------------> |       FastAPI Backend       |
|  (Tailwind + Lucide)  |                                 |  /upload /chat /documents   |
+-----------------------+                                 +--------------+--------------+
                                                                         |
                          +----------------------------------------------+----------------------------------------------+
                          |                                                                                             |
                          v                                                                                             v
         +---------------------------------+                                                           +---------------------------------+
         |     Document Ingestion Flow     |                                                           |        RAG Query Flow           |
         | 1. Validate PDF (type/size/hdr) |                                                           | 1. Embed query (all-MiniLM-L6)  |
         | 2. Extract pages (PyPDF)        |                                                           | 2. Similarity search (ChromaDB) |
         | 3. Chunk text (LangChain)       |                                                           | 3. Build grounded prompt        |
         | 4. Embed chunks (MiniLM-L6-v2)  |                                                           | 4. Generate answer (Gemini API) |
         | 5. Persist vectors (ChromaDB)   |                                                           | 5. Return answer + page sources |
         +---------------------------------+                                                           +---------------------------------+
```

---

## RAG Workflow

1. **Document Loading & Validation**: Uploaded files are validated for `.pdf` extension, `%PDF-` header, non-empty content, and size limit.
2. **Text Extraction (`PyPDF`)**: Text is extracted page-by-page while recording page numbers and detecting Unit/Module headings.
3. **Text Chunking (`LangChain`)**: Extracted text is split via `RecursiveCharacterTextSplitter` (`chunk_size=900`, `chunk_overlap=180`).
4. **Embeddings (`Sentence Transformers`)**: Chunks are embedded into 384-dimensional normalized vectors using `all-MiniLM-L6-v2`.
5. **Vector Storage (`ChromaDB`)**: Vectors and chunk metadata (`document_id`, `filename`, `page_number`, `section`, `chunk_index`) are persisted in `backend/chroma_db/`.
6. **Retrieval**: Student questions are embedded and matched via cosine similarity in ChromaDB (with expanded coverage for whole-syllabus summary/unit-count queries).
7. **Generation (`Gemini API`)**: Retrieved chunks, recent session turns, and strict grounding rules are passed to Gemini to produce a student-friendly answer with page/section citations.

---

## Folder Structure

```text
college-syllabus-bot/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── MessageBubble.jsx
│   │   │   ├── PdfUploadCard.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── ToastBanner.jsx
│   │   ├── constants/
│   │   │   └── suggestions.js
│   │   ├── pages/
│   │   │   ├── AboutPage.jsx
│   │   │   ├── ChatPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── HistoryPage.jsx
│   │   │   └── UploadPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── database/
│   │   │   └── chroma_store.py
│   │   ├── rag/
│   │   │   ├── embeddings.py
│   │   │   ├── pdf_processor.py
│   │   │   ├── pipeline.py
│   │   │   └── retriever.py
│   │   ├── routes/
│   │   │   ├── chat.py
│   │   │   ├── documents.py
│   │   │   └── health.py
│   │   ├── services/
│   │   │   ├── chat_service.py
│   │   │   ├── document_service.py
│   │   │   └── gemini_service.py
│   │   ├── utils/
│   │   │   └── file_validator.py
│   │   ├── config.py
│   │   ├── main.py
│   │   └── schemas.py
│   ├── chroma_db/
│   ├── uploads/
│   ├── .env.example
│   └── requirements.txt
├── .gitignore
└── README.md
```

---

## Installation Instructions

### Prerequisites
- **Python 3.12+**
- **Node.js 20+** and **npm**
- A **Google Gemini API key** from Google AI Studio

### 1. Backend Setup

```bash
cd college-syllabus-bot/backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell)**:
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux**:
  ```bash
  source .venv/bin/activate
  ```

Install Python dependencies:
```bash
pip install -r requirements.txt
```

### 2. Environment Variable Setup

Create `college-syllabus-bot/backend/.env` by copying `.env.example`:

```bash
cp .env.example .env
```

Edit `backend/.env` and set your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
EMBEDDING_MODEL=all-MiniLM-L6-v2
CHUNK_SIZE=900
CHUNK_OVERLAP=180
MAX_FILE_SIZE_MB=15
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000
```

> Never commit `.env` files or hardcode API keys in frontend or backend source code.

### 3. Frontend Setup

```bash
cd college-syllabus-bot/frontend
npm install
```

*(Optional)* If your backend runs on a non-default URL, set `VITE_API_BASE_URL` in `frontend/.env` (defaults to `http://localhost:8000`).

---

## Running the Application

### Start the Backend Server

```bash
cd college-syllabus-bot/backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive Swagger API docs will be available at `http://127.0.0.1:8000/docs`.

### Start the Frontend Dev Server

```bash
cd college-syllabus-bot/frontend
npm run dev
```

*(If port `5173` is reserved on Windows, run `npm run dev -- --port 3000`.)*

---

## API Endpoint Documentation

### `GET /health`
Check API readiness, ChromaDB connection, document count, and whether `GEMINI_API_KEY` is configured.

**Response (`200 OK`)**:
```json
{
  "status": "healthy",
  "service": "College Syllabus Bot API",
  "vector_db_ready": true,
  "documents_count": 1,
  "gemini_configured": true,
  "embedding_model": "all-MiniLM-L6-v2"
}
```

### `POST /upload`
Upload a syllabus PDF (`multipart/form-data` with field `file`, and optional `replace_document_id`).

**Response (`201 Created`)**:
```json
{
  "status": "success",
  "message": "Successfully processed 'cs301_syllabus.pdf' (12 chunks indexed).",
  "document": {
    "document_id": "uuid",
    "filename": "cs301_syllabus.pdf",
    "file_size_bytes": 124512,
    "page_count": 3,
    "chunk_count": 12,
    "uploaded_at": "2026-12-30T10:00:00+00:00",
    "units_detected": ["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5"],
    "preview_text": "..."
  }
}
```

### `GET /documents`
Return all indexed syllabus documents and their metadata.

### `DELETE /documents/{document_id}`
Delete a syllabus document, its stored PDF, and all associated vectors in ChromaDB.

### `POST /chat`
Ask a question grounded in the selected syllabus PDF.

**Request**:
```json
{
  "question": "What topics are covered in Unit 3?",
  "document_id": "uuid",
  "history": [
    { "role": "user", "content": "How many units are in this syllabus?" },
    { "role": "assistant", "content": "There are 5 units..." }
  ],
  "top_k": 6
}
```

**Response (`200 OK`)**:
```json
{
  "answer": "Unit 3 covers Normalization and Transaction Management...",
  "document_id": "uuid",
  "filename": "cs301_syllabus.pdf",
  "found_in_syllabus": true,
  "sources": [
    {
      "document_id": "uuid",
      "filename": "cs301_syllabus.pdf",
      "page_number": 2,
      "section": "UNIT 3: Normalization and Transaction Management",
      "chunk_index": 1,
      "similarity_score": 0.78,
      "excerpt": "..."
    }
  ]
}
```

---

## Screenshots

- **Dashboard**: Syllabus metrics, detected units, RAG engine health, and suggested questions.
- **Upload Syllabus**: Drag-and-drop PDF uploader with progress status, replacement toggle, and indexed document library.
- **AI Chat**: ChatGPT-style conversational interface with expandable page/section source citations.
- **Chat History & About Project**: Searchable session Q&A log and visual RAG architecture breakdown.

*(Add captured screenshots of your running UI in a `docs/screenshots/` folder when publishing to GitHub.)*

---

## Future Enhancements

- OCR support (Tesseract / Gemini multimodal) for scanned image-only syllabus PDFs.
- Persistent database-backed chat history (SQLite / PostgreSQL) across browser refreshes.
- Automatic study-plan & exam-revision timetable generator from syllabus units.
- Multi-syllabus cross-course comparison and export of unit summaries to Markdown/PDF.
