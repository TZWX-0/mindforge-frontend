import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Brain,
  GitFork,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { getStats, reprocessDocument } from '../../api/client';
import { log } from '../../stores/logStore';
import { usePolling } from '../../hooks/usePolling';
import type { ProjectStats } from '../../types';

const CATEGORY_COLORS: Record<string, string> = {
  '算法': '#3b82f6',
  '数据结构': '#8b5cf6',
  '架构': '#f59e0b',
  '概念': '#10b981',
  '工具': '#ec4899',
  '设计模式': '#06b6d4',
  '模型架构': '#f97316',
  '技术': '#6366f1',
};
const DEFAULT_COLOR = '#64748b';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

export default function StatusPanel({ collapsed, onToggle }: Props) {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [reprocessing, setReprocessing] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  usePolling(refresh, 8000);

  const handleReprocess = async (docId: number) => {
    setReprocessing(docId);
    try {
      await reprocessDocument(docId);
      log.success('重新处理已提交', `id=${docId}`);
      await refresh();
    } catch (e: any) {
      log.error('重新处理失败', `id=${docId}: ${e.message}`);
    } finally {
      setReprocessing(null);
    }
  };

  if (collapsed) {
    return (
      <div className="w-10 border-l border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col items-center pt-3">
        <button onClick={onToggle} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ChevronLeft size={16} />
        </button>
      </div>
    );
  }

  if (loading || !stats) {
    return (
      <div className="w-72 border-l border-[var(--border)] bg-[var(--bg-secondary)] flex items-center justify-center">
        <Loader2 size={20} className="animate-spin text-[var(--text-secondary)]" />
      </div>
    );
  }

  const maxCatCount = Math.max(...Object.values(stats.categories), 1);

  return (
    <div className="w-72 border-l border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-[var(--border)] flex items-center justify-between">
        <span className="text-sm font-semibold text-[var(--text-primary)]">项目概览</span>
        <button onClick={onToggle} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Stat Cards */}
        <div className="grid grid-cols-3 gap-2">
          <StatCard icon={<FileText size={14} />} label="文档" value={stats.documents.total} color="#3b82f6" />
          <StatCard icon={<Brain size={14} />} label="概念" value={stats.concept_count} color="#10b981" />
          <StatCard icon={<GitFork size={14} />} label="关系" value={stats.relationship_count} color="#f59e0b" />
        </div>

        {/* Document Status */}
        <section>
          <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">文档状态</h3>
          <div className="space-y-1.5">
            <StatusRow label="已完成" count={stats.documents.completed} color="#4ade80" total={stats.documents.total} />
            <StatusRow label="处理中" count={stats.documents.processing} color="#facc15" total={stats.documents.total} />
            <StatusRow label="等待中" count={stats.documents.pending} color="#94a3b8" total={stats.documents.total} />
            <StatusRow label="失败" count={stats.documents.failed} color="#f87171" total={stats.documents.total} />
          </div>

          {/* Failed docs with reprocess */}
          {stats.recent_documents
            .filter((d) => d.status === 'failed')
            .map((doc) => (
              <div
                key={doc.id}
                className="mt-2 flex items-center gap-2 px-2 py-1.5 rounded bg-red-900/20 border border-red-900/30 text-xs"
              >
                <AlertCircle size={12} className="text-red-400 shrink-0" />
                <span className="truncate flex-1 text-red-300" title={doc.filename}>
                  {doc.filename.length > 20 ? doc.filename.slice(0, 20) + '...' : doc.filename}
                </span>
                <button
                  onClick={() => handleReprocess(doc.id)}
                  disabled={reprocessing === doc.id}
                  className="text-red-300 hover:text-white shrink-0 disabled:opacity-50"
                  title="重新处理"
                >
                  {reprocessing === doc.id ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <RefreshCw size={12} />
                  )}
                </button>
              </div>
            ))}
        </section>

        {/* Category Distribution */}
        {Object.keys(stats.categories).length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">分类分布</h3>
            <div className="space-y-1.5">
              {Object.entries(stats.categories)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, count]) => (
                  <div key={cat} className="flex items-center gap-2 text-xs">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[cat] || DEFAULT_COLOR }}
                    />
                    <span className="w-16 truncate text-[var(--text-secondary)]">{cat}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(count / maxCatCount) * 100}%`,
                          backgroundColor: CATEGORY_COLORS[cat] || DEFAULT_COLOR,
                        }}
                      />
                    </div>
                    <span className="text-[var(--text-secondary)] w-5 text-right">{count}</span>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Top Concepts */}
        {stats.top_concepts.length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">重要概念</h3>
            <div className="space-y-1">
              {stats.top_concepts.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/concept/${c.id}`)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[var(--bg-tertiary)] transition-colors text-left"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[c.category] || DEFAULT_COLOR }}
                  />
                  <span className="text-xs truncate flex-1">{c.name}</span>
                  <span className="text-[10px] text-[var(--text-secondary)]">
                    {(c.importance * 100).toFixed(0)}%
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Recent Documents */}
        {stats.recent_documents.length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">最近文档</h3>
            <div className="space-y-1">
              {stats.recent_documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded text-xs"
                >
                  <DocStatusDot status={doc.status} />
                  <span className="truncate flex-1 text-[var(--text-secondary)]" title={doc.filename}>
                    {doc.filename.length > 22 ? doc.filename.slice(0, 22) + '...' : doc.filename}
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                    {doc.chunk_count} 块
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/* ---------- Sub-components ---------- */

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="p-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-center">
      <div className="flex justify-center mb-1" style={{ color }}>
        {icon}
      </div>
      <div className="text-lg font-bold leading-none">{value}</div>
      <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">{label}</div>
    </div>
  );
}

function StatusRow({
  label,
  count,
  color,
  total,
}: {
  label: string;
  count: number;
  color: string;
  total: number;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-10 text-[var(--text-secondary)]">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-4 text-right text-[var(--text-secondary)]">{count}</span>
    </div>
  );
}

function DocStatusDot({ status }: { status: string }) {
  const color =
    status === 'completed'
      ? 'bg-green-400'
      : status === 'processing'
        ? 'bg-yellow-400 animate-pulse'
        : status === 'failed'
          ? 'bg-red-400'
          : 'bg-gray-400';
  return <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${color}`} />;
}
