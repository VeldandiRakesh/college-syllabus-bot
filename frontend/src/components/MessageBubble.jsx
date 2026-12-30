import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  User,
} from 'lucide-react';

function FormattedAnswer({ text }) {
  const lines = text.split('\n');

  const renderInlineBold = (line) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <div key={index} className="h-1.5" />;

        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const cleanHeading = line.replace(/^#{1,3}\s+/, '');
          return (
            <h4 key={index} className="pt-1 text-sm font-bold text-slate-900">
              {renderInlineBold(cleanHeading)}
            </h4>
          );
        }

        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }

        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="shrink-0 font-semibold text-blue-700">{match[1]}</span>
              <span>{renderInlineBold(match[2])}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export default function MessageBubble({ message }) {
  const [showSources, setShowSources] = useState(false);
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[85%] items-start gap-3 sm:max-w-[75%]">
          <div className="rounded-2xl rounded-tr-sm bg-blue-600 px-4 py-3 text-sm leading-relaxed text-white shadow-sm">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
            <User className="h-4 w-4" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="flex max-w-[92%] items-start gap-3 sm:max-w-[82%]">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm">
          <Bot className="h-4 w-4" />
        </div>

        <div className="flex-1 rounded-2xl rounded-tl-sm border border-blue-100 bg-white px-4 py-3.5 shadow-sm">
          {message.foundInSyllabus === false && (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
              <AlertTriangle className="h-3 w-3" />
              Not found in uploaded syllabus
            </div>
          )}

          <FormattedAnswer text={message.content} />

          {/* Action bar & sources toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-2">
              {message.sources && message.sources.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSources((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>
                    {message.sources.length} Source Reference
                    {message.sources.length > 1 ? 's' : ''}
                  </span>
                  {showSources ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              {message.filename && (
                <span className="text-[11px] text-slate-400">{message.filename}</span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              title="Copy answer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {showSources && message.sources && message.sources.length > 0 && (
            <div className="mt-2.5 space-y-2">
              {message.sources.map((src, idx) => (
                <div
                  key={`${src.chunk_index}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-slate-700">
                    <span>
                      Page {src.page_number} • {src.section}
                    </span>
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] text-blue-700">
                      Match: {Math.round(src.similarity_score * 100)}%
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{src.excerpt}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
