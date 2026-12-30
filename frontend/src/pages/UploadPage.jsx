import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Loader2,
  MessageSquareText,
  Trash2,
} from 'lucide-react';
import PdfUploadCard from '../components/PdfUploadCard';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function UploadPage({
  documents,
  activeDocument,
  onSelectDocument,
  onUpload,
  onDeleteDocument,
  isUploading,
  uploadProgress,
  processingStatus,
  onValidationError,
  onOpenChat,
}) {
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (docId) => {
    setDeletingId(docId);
    try {
      await onDeleteDocument(docId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <PdfUploadCard
        onUpload={onUpload}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        processingStatus={processingStatus}
        activeDocument={activeDocument}
        onValidationError={onValidationError}
      />

      {/* Uploaded Syllabi Library */}
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Uploaded Syllabi ({documents.length})
            </h3>
            <p className="text-xs text-slate-500">
              Select which syllabus PDF the chatbot should use, or delete old files from ChromaDB.
            </p>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            No syllabi uploaded yet. Upload your first PDF above to start asking questions.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {documents.map((doc) => {
              const isActive = activeDocument?.document_id === doc.document_id;
              return (
                <div
                  key={doc.document_id}
                  className={`flex flex-col gap-4 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                    isActive
                      ? 'border-blue-400 bg-blue-50/40'
                      : 'border-slate-200 bg-white hover:border-blue-200'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                      <h4 className="truncate text-sm font-semibold text-slate-900">
                        {doc.filename}
                      </h4>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Active
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatBytes(doc.file_size_bytes)} • {doc.page_count} page(s) •{' '}
                      {doc.chunk_count} chunks indexed
                    </p>

                    {doc.units_detected?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {doc.units_detected.slice(0, 6).map((unit) => (
                          <span
                            key={unit}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {unit}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => onSelectDocument(doc.document_id)}
                        className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                      >
                        Set Active
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDocument(doc.document_id);
                        onOpenChat();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Chat
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === doc.document_id}
                      onClick={() => handleDelete(doc.document_id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      title="Delete syllabus and vectors"
                    >
                      {deletingId === doc.document_id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
