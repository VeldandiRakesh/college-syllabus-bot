import React, { useRef, useState } from 'react';
import { CheckCircle2, FileText, Loader2, RefreshCw, UploadCloud } from 'lucide-react';
import { MAX_PDF_SIZE_BYTES, MAX_PDF_SIZE_MB } from '../constants/suggestions';

export default function PdfUploadCard({
  onUpload,
  isUploading,
  uploadProgress,
  processingStatus,
  activeDocument,
  onValidationError,
}) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);

  const validateAndSubmit = (file) => {
    if (!file) return;

    const isPdf =
      file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (!isPdf) {
      onValidationError('Invalid file type. Please choose a valid .pdf syllabus file.');
      return;
    }

    if (file.size === 0) {
      onValidationError('The selected PDF file is empty.');
      return;
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      onValidationError(`PDF size exceeds the ${MAX_PDF_SIZE_MB} MB limit.`);
      return;
    }

    onUpload(file, replaceExisting && activeDocument ? activeDocument.document_id : null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (isUploading) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    validateAndSubmit(droppedFile);
  };

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Upload Semester Syllabus PDF
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            PDF text is extracted, chunked with LangChain, embedded, and stored in ChromaDB.
          </p>
        </div>

        {activeDocument && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs font-medium text-blue-800">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="h-4 w-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
            />
            <RefreshCw className="h-3.5 w-3.5" />
            Replace current syllabus
          </label>
        )}
      </div>

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          if (!isUploading) setDragActive(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isUploading) setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragActive(false);
        }}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-blue-200 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40'
        } ${isUploading ? 'pointer-events-none opacity-80' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            validateAndSubmit(selected);
            e.target.value = '';
          }}
        />

        {isUploading ? (
          <div className="flex flex-col items-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <p className="mt-3 text-sm font-semibold text-blue-800">
              {processingStatus || 'Processing syllabus PDF...'}
            </p>
            <div className="mt-3 h-2 w-56 overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${Math.max(uploadProgress, 18)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Generating Sentence Transformer embeddings & indexing in ChromaDB
            </p>
          </div>
        ) : (
          <>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <UploadCloud className="h-7 w-7" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Drag & drop your syllabus PDF here, or{' '}
              <span className="text-blue-600 underline">browse files</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports standard text-based PDFs up to {MAX_PDF_SIZE_MB} MB
            </p>
          </>
        )}
      </div>

      {/* Processing Status Footer */}
      {processingStatus && !isUploading && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{processingStatus}</span>
        </div>
      )}

      {activeDocument && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <FileText className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="truncate font-semibold text-slate-800">
              Current PDF: {activeDocument.filename}
            </span>
          </div>
          <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 font-medium text-blue-700">
            Indexed ({activeDocument.chunk_count} chunks)
          </span>
        </div>
      )}
    </div>
  );
}
