import React from 'react';
import {
  Cpu,
  Database,
  FileSearch,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const RAG_STEPS = [
  {
    step: '01',
    title: 'PDF Text Extraction (PyPDF)',
    desc: 'Reads the uploaded semester syllabus page-by-page while preserving page numbers and unit headings.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'LangChain Text Chunking',
    desc: 'Splits long syllabus pages into overlapping semantic chunks so unit boundaries and topics stay intact.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'Sentence Transformer Embeddings',
    desc: 'Converts every chunk into dense normalized vectors using the all-MiniLM-L6-v2 model.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Persistent ChromaDB Storage',
    desc: 'Stores vectors and chunk metadata on disk in ChromaDB for fast cosine similarity retrieval.',
    icon: Database,
  },
  {
    step: '05',
    title: 'Similarity Retrieval',
    desc: 'Matches each student question against indexed syllabus chunks and pulls the most relevant excerpts.',
    icon: FileSearch,
  },
  {
    step: '06',
    title: 'Grounded Gemini Generation',
    desc: 'Google Gemini generates clear, student-friendly explanations strictly grounded in retrieved context.',
    icon: Sparkles,
  },
];

const TECH_STACK = [
  'React 19 + Vite',
  'Tailwind CSS',
  'Axios',
  'Lucide Icons',
  'Python + FastAPI',
  'Uvicorn',
  'Google Gemini API',
  'LangChain',
  'Sentence Transformers',
  'ChromaDB',
  'PyPDF',
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              About College Syllabus Bot
            </h2>
            <p className="text-sm text-slate-500">
              Portfolio-grade Retrieval-Augmented Generation (RAG) academic assistant
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          College Syllabus Bot helps students understand their semester syllabus PDFs without
          guessing or hallucinated answers. Every response is strictly grounded in text
          retrieved from the uploaded PDF via ChromaDB vector search, with transparent page
          and section references. If a topic is not in the uploaded syllabus, the assistant
          explicitly tells you so.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {TECH_STACK.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* RAG Pipeline Steps */}
      <div>
        <h3 className="mb-3 text-base font-bold text-slate-900">
          How the RAG Pipeline Works
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {RAG_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-blue-400">STEP {item.step}</span>
                </div>
                <h4 className="mt-3 text-sm font-bold text-slate-900">{item.title}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
