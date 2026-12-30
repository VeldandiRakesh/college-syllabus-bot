import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  FileText,
  FileUp,
  Layers,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { SUGGESTED_QUESTIONS } from '../constants/suggestions';

export default function DashboardPage({
  documents,
  activeDocument,
  health,
  onNavigate,
  onAskSuggested,
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-6 text-white shadow-md sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Retrieval-Augmented Generation (RAG) Powered
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Your Smart Semester Syllabus Assistant
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-blue-100 sm:text-base">
              Upload your college course syllabus PDF and get accurate, easy-to-understand
              explanations, unit breakdowns, exam prep summaries, and source page references.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
            >
              <FileUp className="h-4 w-4" />
              {activeDocument ? 'Upload / Replace PDF' : 'Upload Syllabus PDF'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-blue-800/40 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-blue-800/60"
            >
              <MessageSquareText className="h-4 w-4" />
              Open AI Chat
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Syllabus
            </span>
            <FileText className="h-4 w-4 text-blue-600" />
          </div>
          <p
            className="mt-2 truncate text-base font-bold text-slate-900"
            title={activeDocument?.filename || 'None'}
          >
            {activeDocument ? activeDocument.filename : 'Not Uploaded'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeDocument
              ? `${activeDocument.page_count} page(s) extracted`
              : 'Upload a PDF to start'}
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Indexed Chunks
            </span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {activeDocument ? activeDocument.chunk_count : 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Stored in ChromaDB vector store
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Uploaded PDFs
            </span>
            <BookOpen className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{documents.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            Available in document library
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              RAG Engine
            </span>
            <Database className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <CheckCircle2
              className={`h-5 w-5 ${
                health?.vector_db_ready ? 'text-emerald-500' : 'text-amber-500'
              }`}
            />
            <span className="text-base font-bold text-slate-900">
              {health?.vector_db_ready ? 'Online' : 'Offline'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {health?.gemini_configured
              ? 'Gemini API connected'
              : 'Configure GEMINI_API_KEY in .env'}
          </p>
        </div>
      </div>

      {/* Active Syllabus Units + Suggested Questions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Detected Units Card */}
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm lg:col-span-1">
          <h3 className="text-base font-semibold text-slate-900">Syllabus Overview</h3>
          {activeDocument ? (
            <div className="mt-3 space-y-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Detected Units / Modules
                </p>
                {activeDocument.units_detected?.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeDocument.units_detected.map((unit) => (
                      <span
                        key={unit}
                        className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"
                      >
                        {unit}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    No explicit unit headings detected; full text is indexed.
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Extracted Text Preview
                </p>
                <p className="mt-1.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                  {activeDocument.preview_text}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-blue-200 bg-blue-50/40 p-5 text-center">
              <p className="text-sm font-medium text-slate-700">No syllabus active</p>
              <p className="mt-1 text-xs text-slate-500">
                Upload your semester syllabus PDF to inspect units and start chatting.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Go to Upload <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Suggested Questions Card */}
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Suggested Syllabus Questions
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Click any question below to ask the AI Chatbot immediately.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => onAskSuggested(question)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-slate-50/70 p-3.5 text-left transition hover:border-blue-300 hover:bg-blue-50"
              >
                <span className="text-sm font-medium text-slate-700 group-hover:text-blue-800">
                  {question}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
