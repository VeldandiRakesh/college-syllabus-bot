import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

export function extractErrorMessage(error) {
  if (error.response?.data?.detail) {
    return typeof error.response.data.detail === 'string'
      ? error.response.data.detail
      : JSON.stringify(error.response.data.detail);
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out while waiting for the AI server. Please try again.';
  }
  if (error.request && !error.response) {
    return 'Cannot reach the backend server. Please verify FastAPI is running on ' + API_BASE_URL;
  }
  return error.message || 'An unexpected error occurred.';
}

export async function checkHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}

export async function getDocuments() {
  const { data } = await apiClient.get('/documents');
  return data;
}

export async function uploadSyllabus(file, replaceDocumentId = null, onProgress = null) {
  const formData = new FormData();
  formData.append('file', file);
  if (replaceDocumentId) {
    formData.append('replace_document_id', replaceDocumentId);
  }

  const { data } = await apiClient.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(pct);
      }
    },
  });
  return data;
}

export async function deleteDocument(documentId) {
  const { data } = await apiClient.delete(`/documents/${documentId}`);
  return data;
}

export async function askSyllabusQuestion({ question, documentId, history = [], topK = 6 }) {
  const { data } = await apiClient.post('/chat', {
    question,
    document_id: documentId || null,
    history: history.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    top_k: topK,
  });
  return data;
}
