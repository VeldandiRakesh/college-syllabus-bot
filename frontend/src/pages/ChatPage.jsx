import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  FileText,
  FileUp,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import MessageBubble from '../components/MessageBubble';
import { SUGGESTED_QUESTIONS } from '../constants/suggestions';

export default function ChatPage({
  documents,
  activeDocument,
  onSelectDocument,
  messages,
  isGenerating,
  onSendMessage,
  onClearChat,
  onNavigateUpload,
}) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isGenerating || !activeDocument) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Chat Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-white px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <FileText className="h-4 w-4 shrink-0 text-blue-600" />
          {documents.length > 0 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="active-syllabus-select" className="sr-only">
                Active Syllabus
              </label>
              <select
                id="active-syllabus-select"
                value={activeDocument?.document_id || ''}
                onChange={(e) => onSelectDocument(e.target.value)}
                className="max-w-[220px] truncate rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none sm:max-w-xs"
              >
                {documents.map((doc) => (
                  <option key={doc.document_id} value={doc.document_id}>
                    {doc.filename} ({doc.page_count}p)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-xs font-medium text-slate-500">
              No syllabus uploaded
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNavigateUpload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Upload PDF</span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Message Thread */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {!activeDocument ? (
            <div className="mt-8 rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                <FileUp className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                Upload a Syllabus PDF to Start Chatting
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                College Syllabus Bot answers strictly from your uploaded syllabus PDF with
                page and unit citations.
              </p>
              <button
                type="button"
                onClick={onNavigateUpload}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <FileUp className="h-4 w-4" />
                Upload Syllabus PDF
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Ask Anything About {activeDocument.filename}
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-500">
                Try one of these sample questions or type your own below.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onSendMessage(q)}
                    className="rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
          )}

          {/* Loading animation while generating */}
          {isGenerating && (
            <div className="flex justify-start">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-700 text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-blue-100 bg-white px-4 py-3.5 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600 [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600 [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600" />
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      Searching syllabus chunks & generating grounded answer...
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input Composer */}
      <div className="border-t border-blue-100 bg-white px-4 py-3.5 sm:px-6">
        <form onSubmit={handleSubmit} className="mx-auto flex max-w-4xl items-end gap-2.5">
          <div className="relative flex-1">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!activeDocument || isGenerating}
              placeholder={
                activeDocument
                  ? `Ask a question about ${activeDocument.filename}...`
                  : 'Upload a syllabus PDF first to ask questions...'
              }
              className="max-h-36 min-h-[46px] w-full resize-none rounded-xl border border-blue-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={!activeDocument || isGenerating || !input.trim()}
            className="flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
            aria-label="Send question"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
        <p className="mx-auto mt-1.5 max-w-4xl text-center text-[11px] text-slate-400">
          Answers are generated strictly from your uploaded syllabus PDF using RAG.
        </p>
      </div>
    </div>
  );
}
