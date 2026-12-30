import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ToastBanner from './components/ToastBanner';
import AboutPage from './pages/AboutPage';
import ChatPage from './pages/ChatPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import UploadPage from './pages/UploadPage';
import {
  askSyllabusQuestion,
  checkHealth,
  deleteDocument,
  extractErrorMessage,
  getDocuments,
  uploadSyllabus,
} from './services/api';

const TAB_TITLES = {
  dashboard: 'Dashboard',
  upload: 'Upload Syllabus',
  chat: 'AI Chat',
  history: 'Chat History',
  about: 'About Project',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [health, setHealth] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [activeDocumentId, setActiveDocumentId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [sessionHistory, setSessionHistory] = useState([]);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStatus, setProcessingStatus] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [notification, setNotification] = useState(null);

  const showNotification = useCallback((type, message) => {
    setNotification({ type, message });
  }, []);

  const refreshBackendState = useCallback(async () => {
    try {
      const [healthData, docsData] = await Promise.all([checkHealth(), getDocuments()]);
      setHealth(healthData);
      const list = docsData.documents || [];
      setDocuments(list);
      setActiveDocumentId((prev) => {
        if (prev && list.some((d) => d.document_id === prev)) return prev;
        return list.length > 0 ? list[0].document_id : null;
      });
    } catch (err) {
      setHealth(null);
      showNotification('error', extractErrorMessage(err));
    }
  }, [showNotification]);

  useEffect(() => {
    refreshBackendState();
  }, [refreshBackendState]);

  const activeDocument = useMemo(
    () => documents.find((d) => d.document_id === activeDocumentId) || null,
    [documents, activeDocumentId]
  );

  const handleUpload = async (file, replaceDocId = null) => {
    setIsUploading(true);
    setUploadProgress(15);
    setProcessingStatus(`Uploading "${file.name}" and extracting text...`);
    setNotification(null);

    try {
      const result = await uploadSyllabus(file, replaceDocId, (pct) => {
        setUploadProgress(pct);
        if (pct >= 100) {
          setProcessingStatus('Chunking text & storing embeddings in ChromaDB...');
        }
      });

      const uploadedDoc = result.document;
      setProcessingStatus(
        `Ready! "${uploadedDoc.filename}" (${uploadedDoc.chunk_count} chunks indexed)`
      );
      showNotification('success', result.message);

      await refreshBackendState();
      setActiveDocumentId(uploadedDoc.document_id);
      if (replaceDocId) {
        setMessages([]);
      }
    } catch (err) {
      setProcessingStatus('');
      showNotification('error', extractErrorMessage(err));
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteDocument = async (docId) => {
    try {
      const res = await deleteDocument(docId);
      showNotification('success', res.message);
      if (activeDocumentId === docId) {
        setMessages([]);
      }
      await refreshBackendState();
    } catch (err) {
      showNotification('error', extractErrorMessage(err));
    }
  };

  const handleSelectDocument = (docId) => {
    if (docId !== activeDocumentId) {
      setActiveDocumentId(docId);
      setMessages([]);
    }
  };

  const handleSendMessage = async (questionText) => {
    if (!activeDocument) {
      showNotification('error', 'Please upload a syllabus PDF before asking questions.');
      setActiveTab('upload');
      return;
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: questionText,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsGenerating(true);
    setNotification(null);

    try {
      const response = await askSyllabusQuestion({
        question: questionText,
        documentId: activeDocument.document_id,
        history: messages.slice(-6),
        topK: 6,
      });

      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        sources: response.sources || [],
        filename: response.filename,
        foundInSyllabus: response.found_in_syllabus,
      };

      setMessages((prev) => [...prev, botMsg]);
      setSessionHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          question: questionText,
          answer: response.answer,
          filename: response.filename,
          sources: response.sources || [],
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
        ...prev,
      ]);
    } catch (err) {
      const errMsg = extractErrorMessage(err);
      showNotification('error', errMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: `Unable to generate an answer right now: ${errMsg}`,
          sources: [],
          filename: activeDocument.filename,
          foundInSyllabus: false,
        },
      ]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAskSuggested = (question) => {
    if (!activeDocument) {
      showNotification('error', 'Upload a syllabus PDF first to try suggested questions.');
      setActiveTab('upload');
      return;
    }
    setActiveTab('chat');
    handleSendMessage(question);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeDocument={activeDocument}
        health={health}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile/Desktop Header */}
        <header className="flex items-center justify-between border-b border-blue-100 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-blue-50 hover:text-blue-700 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              {TAB_TITLES[activeTab]}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {activeDocument ? (
              <span className="max-w-[180px] truncate rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-medium text-blue-700 sm:max-w-xs">
                {activeDocument.filename}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="rounded-full bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-700"
              >
                Upload Syllabus
              </button>
            )}
          </div>
        </header>

        <ToastBanner
          notification={notification}
          onDismiss={() => setNotification(null)}
        />

        <main className="min-h-0 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardPage
              documents={documents}
              activeDocument={activeDocument}
              health={health}
              onNavigate={setActiveTab}
              onAskSuggested={handleAskSuggested}
            />
          )}

          {activeTab === 'upload' && (
            <UploadPage
              documents={documents}
              activeDocument={activeDocument}
              onSelectDocument={handleSelectDocument}
              onUpload={handleUpload}
              onDeleteDocument={handleDeleteDocument}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              processingStatus={processingStatus}
              onValidationError={(msg) => showNotification('error', msg)}
              onOpenChat={() => setActiveTab('chat')}
            />
          )}

          {activeTab === 'chat' && (
            <ChatPage
              documents={documents}
              activeDocument={activeDocument}
              onSelectDocument={handleSelectDocument}
              messages={messages}
              isGenerating={isGenerating}
              onSendMessage={handleSendMessage}
              onClearChat={() => setMessages([])}
              onNavigateUpload={() => setActiveTab('upload')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryPage
              sessionHistory={sessionHistory}
              onClearHistory={() => setSessionHistory([])}
              onOpenChat={() => setActiveTab('chat')}
            />
          )}

          {activeTab === 'about' && <AboutPage />}
        </main>
      </div>
    </div>
  );
}
