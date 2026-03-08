import axios from 'axios';
import type { GraphData, DocumentInfo, ConceptDetail, LLMSettings, ProjectStats } from '../types';
import { log } from '../stores/logStore';

const api = axios.create({ baseURL: '/api' });


// Documents
export const uploadDocument = async (file: File): Promise<DocumentInfo> => {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post('/documents/upload', form);
  return data;
};

export const uploadUrl = async (url: string): Promise<DocumentInfo> => {
  const { data } = await api.post(`/documents/upload-url?url=${encodeURIComponent(url)}`);
  return data;
};

export const getDocuments = async (): Promise<DocumentInfo[]> => {
  const { data } = await api.get('/documents');
  return data;
};

export const deleteDocument = async (id: number) => {
  await api.delete(`/documents/${id}`);
};

// Graph
export const getGraph = async (docId?: number): Promise<GraphData> => {
  const params = docId ? { doc_id: docId } : {};
  const { data } = await api.get('/graph', { params });
  return data;
};

// Concepts
export const getConcept = async (id: number): Promise<ConceptDetail> => {
  const { data } = await api.get(`/concepts/${id}`);
  return data;
};

// Chat (SSE)
export const chatStream = (
  conceptId: number,
  message: string,
  conversationId: number | null,
  onToken: (token: string) => void,
  onDone: (convId: number) => void,
  onError: (err: string) => void,
) => {
  const controller = new AbortController();

  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      concept_id: conceptId,
      message,
      conversation_id: conversationId,
    }),
    signal: controller.signal,
  }).then(async (resp) => {
    if (!resp.ok) {
      log.error('聊天流连接失败', `status=${resp.status}`);
      onError(`HTTP ${resp.status}`);
      return;
    }
    const reader = resp.body?.getReader();
    if (!reader) return;
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.token) onToken(payload.token);
          if (payload.done) {
            log.success('聊天完成', `conversation=${payload.conversation_id}`);
            onDone(payload.conversation_id);
          }
          if (payload.error) {
            log.error('聊天流错误', payload.error);
            onError(payload.error);
          }
        } catch {}
      }
    }
  }).catch((e) => {
    if (e.name !== 'AbortError') {
      log.error('聊天请求异常', e.message);
      onError(e.message);
    }
  });

  return controller;
};

// Document content
export const getDocumentContent = async (
  docId: number,
): Promise<{ doc_id: number; filename: string; content: string }> => {
  const { data } = await api.get(`/documents/${docId}/content`);
  return data;
};

// Stats
export const getStats = async (): Promise<ProjectStats> => {
  const { data } = await api.get('/stats');
  return data;
};

export const reprocessDocument = async (id: number): Promise<DocumentInfo> => {
  const { data } = await api.post(`/documents/${id}/reprocess`);
  return data;
};

export const reprocessAllDocuments = async (): Promise<{ status: string; count: number }> => {
  const { data } = await api.post('/documents/reprocess-all');
  return data;
};

export const cancelDocument = async (id: number) => {
  const { data } = await api.post(`/documents/${id}/cancel`);
  return data;
};

// Settings
export const getSettings = async (): Promise<LLMSettings> => {
  const { data } = await api.get('/settings');
  return data;
};

export const updateSettings = async (settings: LLMSettings): Promise<LLMSettings> => {
  const { data } = await api.put('/settings', settings);
  return data;
};

export const testConnection = async (settings: LLMSettings) => {
  const { data } = await api.post('/settings/test', settings);
  return data as { success: boolean; message: string };
};
