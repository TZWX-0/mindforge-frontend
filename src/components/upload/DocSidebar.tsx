import { useState, useCallback } from 'react';
import { Upload, Globe, Trash2, FileText, Loader2, ChevronLeft, ChevronRight, RotateCcw, AlertCircle, Square, RefreshCw } from 'lucide-react';
import { uploadDocument, uploadUrl, getDocuments, deleteDocument, reprocessDocument, cancelDocument, reprocessAllDocuments } from '../../api/client';
import { useGraphStore } from '../../stores/graphStore';
import { log } from '../../stores/logStore';
import { usePolling } from '../../hooks/usePolling';
import type { DocumentInfo } from '../../types';

export default function DocSidebar() {
  const [docs, setDocs] = useState<DocumentInfo[]>([]);
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { fetchGraph, selectedDocId, setSelectedDocId } = useGraphStore();

  const refresh = useCallback(async () => {
    try {
      const list = await getDocuments();
      setDocs(list);
    } catch {
      // silently ignore — polling will retry
    }
  }, []);

  usePolling(refresh, 5000);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadDocument(file);
      log.success('文件上传成功', file.name);
      await refresh();
    } catch (err: any) {
      const msg = err.response?.data?.detail || '上传失败';
      log.error('文件上传失败', `${file.name}: ${msg}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleUrlUpload = async () => {
    if (!url.trim()) return;
    setUploading(true);
    try {
      await uploadUrl(url.trim());
      log.success('URL上传成功', url.trim());
      setUrl('');
      await refresh();
    } catch (err: any) {
      const msg = err.response?.data?.detail || '上传失败';
      log.error('URL上传失败', msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const doc = docs.find((d) => d.id === id);
    const name = doc ? doc.filename : `#${id}`;
    if (!window.confirm(`确定要删除「${name}」吗？此操作不可撤销。`)) return;
    try {
      await deleteDocument(id);
      log.success('文档已删除', `id=${id}`);
      if (selectedDocId === id) {
        setSelectedDocId(null);
        fetchGraph();
      }
      refresh();
    } catch (err: any) {
      log.error('删除文档失败', err.message);
    }
  };

  const handleFilter = (docId: number) => {
    if (selectedDocId === docId) {
      setSelectedDocId(null);
      fetchGraph();
    } else {
      setSelectedDocId(docId);
      fetchGraph(docId);
    }
  };

  const handleReprocess = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await reprocessDocument(id);
      log.success('已重新触发处理');
      refresh();
    } catch (err: any) {
      log.error('重新处理失败', err.message);
    }
  };

  const handleCancel = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await cancelDocument(id);
      log.success('已发送取消请求');
      refresh();
    } catch (err: any) {
      log.error('取消失败', err.message);
    }
  };

  const handleReprocessAll = async () => {
    const completedCount = docs.filter((d) => d.status === 'completed').length;
    if (!completedCount) return;
    if (!window.confirm(`确定要重新处理所有 ${completedCount} 个已完成文档吗？\n旧的提取数据将被清除。`)) return;
    try {
      const result = await reprocessAllDocuments();
      log.success('已触发重新处理', `${result.count} 个文档`);
      refresh();
    } catch (err: any) {
      log.error('批量重新处理失败', err.message);
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case 'processing': return <Loader2 size={14} className="animate-spin text-yellow-400" />;
      case 'completed': return <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />;
      case 'failed': return <AlertCircle size={14} className="text-red-400" />;
      default: return <span className="w-2 h-2 rounded-full bg-gray-400 inline-block" />;
    }
  };

  const progressPercent = (doc: DocumentInfo) => {
    if (doc.status !== 'processing' || !doc.chunk_count) return 0;
    return Math.min(Math.round((doc.processed_chunks / doc.chunk_count) * 100), 99);
  };

  if (collapsed) {
    return (
      <div className="w-10 border-r border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col items-center pt-3">
        <button onClick={() => setCollapsed(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ChevronRight size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 border-r border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-[var(--border)] flex items-center justify-between">
        <span className="text-sm font-semibold text-[var(--text-primary)]">文档</span>
        <div className="flex items-center gap-1">
          {docs.some((d) => d.status === 'completed') && (
            <button
              onClick={handleReprocessAll}
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] p-0.5"
              title="全部重新处理"
            >
              <RefreshCw size={14} />
            </button>
          )}
          <button onClick={() => setCollapsed(true)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <ChevronLeft size={16} />
          </button>
        </div>
      </div>

      {/* Upload */}
      <div className="p-3 space-y-2 border-b border-[var(--border)]">
        <label className="flex items-center gap-2 px-3 py-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm cursor-pointer justify-center">
          <Upload size={14} />
          {uploading ? '上传中...' : '上传文件'}
          <input type="file" className="hidden" accept=".pdf,.md,.docx,.doc" onChange={handleFileUpload} disabled={uploading} />
        </label>
        <div className="flex gap-1">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="输入网页URL"
            className="flex-1 px-2 py-1.5 rounded bg-[var(--bg-primary)] border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--accent)]"
            onKeyDown={(e) => e.key === 'Enter' && handleUrlUpload()}
          />
          <button
            onClick={handleUrlUpload}
            disabled={uploading || !url.trim()}
            className="px-2 py-1.5 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] disabled:opacity-50 text-xs"
          >
            <Globe size={12} />
          </button>
        </div>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto">
        {docs.map((doc) => (
          <div
            key={doc.id}
            className={`px-3 py-2 cursor-pointer hover:bg-[var(--bg-tertiary)] ${
              selectedDocId === doc.id ? 'bg-[var(--bg-tertiary)]' : ''
            }`}
            onClick={() => handleFilter(doc.id)}
          >
            <div className="flex items-center gap-2 text-sm">
              {statusIcon(doc.status)}
              <FileText size={14} className="text-[var(--text-secondary)] shrink-0" />
              <span className="truncate flex-1" title={doc.filename}>
                {doc.filename.length > 30 ? doc.filename.slice(0, 30) + '...' : doc.filename}
              </span>
              {doc.status === 'processing' && (
                <button
                  onClick={(e) => handleCancel(doc.id, e)}
                  className="text-[var(--text-muted)] hover:text-red-400 shrink-0"
                  title="停止处理"
                >
                  <Square size={10} />
                </button>
              )}
              {(doc.status === 'failed' || doc.status === 'completed') && (
                <button
                  onClick={(e) => handleReprocess(doc.id, e)}
                  className="text-[var(--text-muted)] hover:text-yellow-400 shrink-0"
                  title="重新处理（清除旧数据重新提取）"
                >
                  <RotateCcw size={12} />
                </button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                className="text-[var(--text-muted)] hover:text-red-500 shrink-0"
              >
                <Trash2 size={12} />
              </button>
            </div>
            {/* Progress for processing docs */}
            {doc.status === 'processing' && (
              <div className="mt-1.5 ml-5">
                <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] mb-0.5">
                  <span>{doc.processing_stage || '准备中...'}</span>
                  <span>{doc.chunk_count > 0 ? `${doc.processed_chunks}/${doc.chunk_count}` : ''}</span>
                </div>
                <div className="h-1 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-yellow-400 transition-all duration-500"
                    style={{ width: `${progressPercent(doc)}%` }}
                  />
                </div>
              </div>
            )}
            {/* Error message for failed docs */}
            {doc.status === 'failed' && doc.error_message && (
              <p className="mt-1 ml-5 text-[10px] text-red-400 truncate" title={doc.error_message}>
                {doc.error_message}
              </p>
            )}
          </div>
        ))}
        {docs.length === 0 && (
          <p className="text-center text-[var(--text-secondary)] text-xs py-4">暂无文档</p>
        )}
      </div>
    </div>
  );
}
