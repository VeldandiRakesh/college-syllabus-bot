import React, { useMemo, useState } from 'react';
import {
  Clock,
  FileText,
  History,
  MessageSquareText,
  Search,
  Trash2,
} from 'lucide-react';

export default function HistoryPage({ sessionHistory, onClearHistory, onOpenChat }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return sessionHistory;
    return sessionHistory.filter(
      (item) =>
        item.question.toLowerCase().includes(term) ||
        item.answer.toLowerCase().includes(term) ||
        (item.filename || '').toLowerCase().includes(term)
    );
  }, [sessionHistory, search]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Session Chat History
          </h2>
          <p className="text-xs text-slate-500">
            Review all questions and syllabus answers from your current study session.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search history..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          {sessionHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <History className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            {sessionHistory.length === 0
              ? 'No Chat History Yet'
              : 'No Matching Questions Found'}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {sessionHistory.length === 0
              ? 'Ask questions in AI Chat to build your session history.'
              : 'Try a different search keyword.'}
          </p>
          {sessionHistory.length === 0 && (
            <button
              type="button"
              onClick={onOpenChat}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Go to AI Chat
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-blue-700">
                  <FileText className="h-3.5 w-3.5" />
                  {entry.filename}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {entry.timestamp}
                </span>
              </div>

              <h4 className="mt-2.5 text-sm font-bold text-slate-900">
                Q: {entry.question}
              </h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {entry.answer}
              </p>

              {entry.sources?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                  {entry.sources.map((src, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                    >
                      Page {src.page_number} • {src.section}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
