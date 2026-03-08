import { useEffect, useRef, useState } from 'react';
import { X, FileText, Loader2 } from 'lucide-react';
import { getDocumentContent } from '../../api/client';
import Markdown from '../common/Markdown';

interface Props {
  docId: number;
  docName: string;
  excerpt: string;
  onClose: () => void;
}

export default function SourceViewer({ docId, docName, excerpt, onClose }: Props) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getDocumentContent(docId)
      .then((res) => setContent(res.content))
      .catch(() => setContent('无法加载文档内容'))
      .finally(() => setLoading(false));
  }, [docId]);

  // Auto-scroll to highlighted excerpt after content loads
  useEffect(() => {
    if (!loading && highlightRef.current) {
      setTimeout(() => {
        highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [loading, content]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  /**
   * Render document content with the excerpt highlighted.
   * We find the excerpt in the raw text and split around it.
   */
  const renderContent = () => {
    if (!content || !excerpt) {
      return <Markdown>{content}</Markdown>;
    }

    const idx = content.indexOf(excerpt);
    if (idx === -1) {
      // Fallback: try a normalized search (collapse whitespace)
      const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
      const normContent = normalize(content);
      const normExcerpt = normalize(excerpt);
      const normIdx = normContent.indexOf(normExcerpt);

      if (normIdx === -1) {
        return (
          <>
            <div className="mb-4 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/30">
              <p className="text-sm text-yellow-700 dark:text-yellow-400 font-medium mb-1">
                目标摘录
              </p>
              <p className="text-sm text-[var(--text-secondary)] italic">"{excerpt}"</p>
            </div>
            <Markdown>{content}</Markdown>
          </>
        );
      }

      // Map normalized index back to original by counting characters
      let origIdx = 0;
      let normI = 0;
      while (normI < normIdx && origIdx < content.length) {
        const origChar = content[origIdx];
        const normChar = normContent[normI];
        if (/\s/.test(origChar) && origChar !== normChar) {
          origIdx++;
        } else {
          origIdx++;
          normI++;
        }
      }

      // Find the end in original text
      let origEnd = origIdx;
      let excI = 0;
      while (excI < normExcerpt.length && origEnd < content.length) {
        const origChar = content[origEnd];
        const excChar = normExcerpt[excI];
        if (/\s/.test(origChar) && origChar !== excChar) {
          origEnd++;
        } else {
          origEnd++;
          excI++;
        }
      }

      const before = content.slice(0, origIdx);
      const match = content.slice(origIdx, origEnd);
      const after = content.slice(origEnd);

      return (
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--text-secondary)]">
          {before}
          <span
            ref={highlightRef}
            className="bg-yellow-200 dark:bg-yellow-700/50 text-[var(--text-primary)] px-0.5 rounded"
          >
            {match}
          </span>
          {after}
        </pre>
      );
    }

    const before = content.slice(0, idx);
    const match = content.slice(idx, idx + excerpt.length);
    const after = content.slice(idx + excerpt.length);

    return (
      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--text-secondary)]">
        {before}
        <span
          ref={highlightRef}
          className="bg-yellow-200 dark:bg-yellow-700/50 text-[var(--text-primary)] px-0.5 rounded"
        >
          {match}
        </span>
        {after}
      </pre>
    );
  };

  return (
    <div
      ref={overlayRef}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
    >
      <div className="w-full max-w-2xl bg-[var(--bg-primary)] h-full flex flex-col shadow-2xl animate-in slide-in-from-right">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border)]">
          <FileText size={18} className="text-[var(--accent)]" />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate">{docName}</h3>
            <p className="text-xs text-[var(--text-muted)]">原文定位</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-[var(--text-muted)]">
              <Loader2 size={20} className="animate-spin mr-2" />
              加载文档内容...
            </div>
          ) : (
            renderContent()
          )}
        </div>
      </div>
    </div>
  );
}
