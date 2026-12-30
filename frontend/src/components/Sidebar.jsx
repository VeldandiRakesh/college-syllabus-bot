import React from 'react';
import {
  BookOpen,
  FileUp,
  GraduationCap,
  History,
  Info,
  LayoutDashboard,
  MessageSquareText,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Syllabus', icon: FileUp },
  { id: 'chat', label: 'AI Chat', icon: MessageSquareText },
  { id: 'history', label: 'Chat History', icon: History },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  activeDocument,
  health,
  isOpen,
  onClose,
}) {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-blue-100 bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-blue-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm shadow-blue-200">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                College Syllabus Bot
              </h1>
              <p className="text-xs font-medium text-blue-600">
                RAG AI Study Assistant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Syllabus & Backend Status Card */}
        <div className="space-y-3 border-t border-blue-100 bg-slate-50/70 p-4">
          <div className="rounded-xl border border-blue-100 bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
              <BookOpen className="h-3.5 w-3.5" />
              Active Syllabus
            </div>
            {activeDocument ? (
              <div className="mt-1.5">
                <p className="truncate text-sm font-semibold text-slate-800" title={activeDocument.filename}>
                  {activeDocument.filename}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeDocument.page_count} pages • {activeDocument.chunk_count} chunks
                </p>
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                No syllabus uploaded yet. Upload a PDF to begin.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between px-1 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span className="font-medium text-slate-600">
                {health?.status === 'healthy' ? 'API Connected' : 'API Offline'}
              </span>
            </div>
            {health && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  health.gemini_configured
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {health.gemini_configured ? 'Gemini Ready' : 'Key Needed'}
              </span>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
