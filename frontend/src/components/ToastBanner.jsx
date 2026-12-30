import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function ToastBanner({ notification, onDismiss }) {
  if (!notification) return null;

  const isError = notification.type === 'error';

  return (
    <div
      role="alert"
      className={`mx-4 mt-3 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm sm:mx-6 ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        )}
        <p className="font-medium leading-relaxed">{notification.message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
