import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Code2,
  Quote,
  Link2,
  Lightbulb,
  Monitor,
  BookHeart,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { getConcept, chatStream } from '../../api/client';
import type { ConceptDetail, LearningMode, SourceExcerpt } from '../../types';
import { getLearningMode } from '../../types';
import { useLearningStore } from '../../stores/learningStore';
import LearningTabs from './LearningTabs';
import type { TabKey } from './LearningTabs';
import CollapsibleSection from './CollapsibleSection';
import ChatPanel from '../chat/ChatPanel';
import Markdown from '../common/Markdown';
import QuizSection from './QuizSection';
import NotesEditor from './NotesEditor';
import ActionChecklist from './ActionChecklist';
import LearningPathPanel from './LearningPathPanel';
import SourceViewer from './SourceViewer';
import MindMapView from '../graph/MindMapView';
import { useGraphStore } from '../../stores/graphStore';

export default function ConceptPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [concept, setConcept] = useState<ConceptDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [modeOverride, setModeOverride] = useState<LearningMode | null>(null);

  const { getProgress, markSectionComplete, toggleBookmark, setLevel } = useLearningStore();
  const { viewMode, nodes, fetchGraph } = useGraphStore();
  const isMindmap = viewMode === 'mindmap';

  // Ensure graph data is loaded for mindmap panel
  useEffect(() => {
    if (isMindmap && nodes.length === 0) fetchGraph();
  }, [isMindmap, nodes.length, fetchGraph]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setActiveTab('overview');
    setModeOverride(null);
    getConcept(Number(id))
      .then(setConcept)
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div className={`${isMindmap ? 'flex' : ''} h-screen bg-[var(--bg-primary)]`}>
        {isMindmap && (
          <div className="w-[400px] border-r border-[var(--border)] shrink-0">
            <MindMapView alwaysNavigate />
          </div>
        )}
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-pulse text-[var(--text-secondary)]">加载中...</div>
        </div>
      </div>
    );
  }

  if (!concept) return null;

  const conceptId = concept.id;
  const progress = getProgress(conceptId);
  const autoMode = getLearningMode(concept.category);
  const mode = modeOverride ?? autoMode;

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    setLevel(conceptId, tab === 'overview' ? 'overview' : tab === 'detail' ? 'detail' : 'deep');
  };

  return (
    <div className={`${isMindmap ? 'flex h-screen' : 'min-h-screen'} bg-[var(--bg-primary)]`}>
      {/* Left: Mind Map (mindmap mode only) */}
      {isMindmap && (
        <div className="w-[400px] border-r border-[var(--border)] shrink-0">
          <MindMapView alwaysNavigate activeConceptId={concept.id} />
        </div>
      )}
      <div className={isMindmap ? 'flex-1 flex flex-col overflow-hidden' : ''}>
      {/* Header */}
      <header className="border-b border-[var(--border)] px-6 py-4 flex items-center gap-4">
        <button
          onClick={() => navigate('/')}
          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{concept.name}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm px-2 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
              {concept.category}
            </span>
            <span className="text-sm text-[var(--text-secondary)]">
              重要性: {(concept.importance * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Mode badge (clickable to toggle) */}
        <button
          onClick={() => setModeOverride(mode === 'technical' ? 'reading' : 'technical')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-medium hover:bg-[var(--bg-secondary)] transition-colors"
          title="点击切换学习模式"
        >
          {mode === 'technical' ? (
            <>
              <Monitor size={14} className="text-blue-500" />
              <span className="text-blue-500">技术模式</span>
            </>
          ) : (
            <>
              <BookHeart size={14} className="text-amber-500" />
              <span className="text-amber-500">阅读模式</span>
            </>
          )}
        </button>

        {/* Bookmark */}
        <button
          onClick={() => toggleBookmark(conceptId)}
          className="text-[var(--text-secondary)] hover:text-[var(--accent)]"
          title={progress.bookmarked ? '取消收藏' : '收藏'}
        >
          {progress.bookmarked ? (
            <BookmarkCheck size={20} className="text-[var(--accent)]" />
          ) : (
            <Bookmark size={20} />
          )}
        </button>
      </header>

      <div className={`flex ${isMindmap ? 'flex-1 overflow-hidden' : 'h-[calc(100vh-73px)]'}`}>
        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <LearningTabs
            activeTab={activeTab}
            onTabChange={handleTabChange}
            completedSections={progress.completedSections}
          />

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'overview' && <OverviewTab concept={concept} mode={mode} />}
            {activeTab === 'detail' && (
              <DetailTab
                concept={concept}
                mode={mode}
                completedSections={progress.completedSections}
                onSectionComplete={(s) => markSectionComplete(conceptId, s)}
              />
            )}
            {activeTab === 'deep' && <DeepTab concept={concept} mode={mode} />}
          </div>
        </main>

        {/* Right: Learning Path */}
        <LearningPathPanel relatedConcepts={concept.related_concepts} />
      </div>
      </div>
    </div>
  );
}

/* ==================== Tab Content Components ==================== */

function OverviewTab({ concept, mode }: { concept: ConceptDetail; mode: LearningMode }) {
  return (
    <div className="space-y-6 max-w-3xl">
      {/* Summary */}
      <section>
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <BookOpen size={18} />
          {mode === 'technical' ? '概念概述' : '内容概述'}
        </h2>
        <p className="text-[var(--text-secondary)] leading-relaxed">{concept.summary}</p>
      </section>

      {/* Mode-specific overview content */}
      {mode === 'technical' ? (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Lightbulb size={18} />
            要点速览
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)]">
              <div className="text-xs text-[var(--text-muted)] mb-1">重要性</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-[var(--bg-tertiary)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${concept.importance * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium">
                  {(concept.importance * 100).toFixed(0)}%
                </span>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)]">
              <div className="text-xs text-[var(--text-muted)] mb-1">分类</div>
              <span className="text-sm font-medium">{concept.category}</span>
            </div>
          </div>
        </section>
      ) : (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Lightbulb size={18} />
            核心观点
          </h2>
          <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] italic">
              {concept.summary}
            </p>
          </div>
        </section>
      )}

      {/* Related concepts preview */}
      {concept.related_concepts.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Link2 size={18} /> 相关概念
          </h2>
          <div className="flex flex-wrap gap-2">
            {concept.related_concepts.slice(0, 8).map((rc) => (
              <Link
                key={rc.id}
                to={`/concept/${rc.id}`}
                className="px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors"
              >
                <span className="text-sm font-medium">{rc.name}</span>
                <span className="text-xs text-[var(--text-secondary)] ml-2">{rc.rel_type}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function DetailTab({
  concept,
  mode,
  completedSections,
  onSectionComplete,
}: {
  concept: ConceptDetail;
  mode: LearningMode;
  completedSections: string[];
  onSectionComplete: (section: string) => void;
}) {
  return (
    <div className="space-y-4 max-w-3xl">
      {/* Full description */}
      <CollapsibleSection
        title="详细描述"
        preview={concept.description.slice(0, 80) + '...'}
        defaultOpen
        completed={completedSections.includes('detail-description')}
        onToggleComplete={() => onSectionComplete('detail-description')}
      >
        <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
          {concept.description}
        </p>
      </CollapsibleSection>

      {/* Source excerpts */}
      {concept.source_excerpts.length > 0 && (
        <ExcerptSection
          excerpts={concept.source_excerpts}
          mode={mode}
          completedSections={completedSections}
          onSectionComplete={onSectionComplete}
        />
      )}

      {/* Technical: code examples hint */}
      {mode === 'technical' && (
        <CollapsibleSection
          title="代码示例"
          preview="查看相关代码片段"
          completed={completedSections.includes('detail-code')}
          onToggleComplete={() => onSectionComplete('detail-code')}
        >
          <div className="flex items-center gap-2 text-sm text-[var(--text-muted)] py-4">
            <Code2 size={16} />
            <span>代码示例将从文档中自动提取（即将支持）</span>
          </div>
        </CollapsibleSection>
      )}
    </div>
  );
}

/* ==================== Excerpt Section with Source Viewer ==================== */

function ExcerptSection({
  excerpts,
  mode,
  completedSections,
  onSectionComplete,
}: {
  excerpts: SourceExcerpt[];
  mode: LearningMode;
  completedSections: string[];
  onSectionComplete: (section: string) => void;
}) {
  const [viewerTarget, setViewerTarget] = useState<SourceExcerpt | null>(null);

  return (
    <>
      <CollapsibleSection
        title={mode === 'technical' ? '原文摘录' : '金句收藏'}
        preview={`${excerpts.length} 条摘录`}
        completed={completedSections.includes('detail-excerpts')}
        onToggleComplete={() => onSectionComplete('detail-excerpts')}
      >
        <div className="space-y-3">
          {excerpts.map((item, i) => (
            <div
              key={i}
              className={`p-3 rounded border text-sm leading-relaxed ${
                mode === 'reading'
                  ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/30 italic'
                  : 'bg-[var(--bg-secondary)] border-[var(--border)]'
              }`}
            >
              {mode === 'reading' && <Quote size={14} className="text-amber-400 mb-1" />}
              <span className="text-[var(--text-secondary)]">"{item.excerpt}"</span>
              {item.doc_id && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-[var(--text-muted)] truncate max-w-[200px]">
                    {item.doc_name}
                  </span>
                  <button
                    onClick={() => setViewerTarget(item)}
                    className="text-xs text-[var(--accent)] hover:underline flex items-center gap-1"
                  >
                    <BookOpen size={12} />
                    查看原文
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {viewerTarget && viewerTarget.doc_id && (
        <SourceViewer
          docId={viewerTarget.doc_id}
          docName={viewerTarget.doc_name}
          excerpt={viewerTarget.excerpt}
          onClose={() => setViewerTarget(null)}
        />
      )}
    </>
  );
}

const DEEP_PROMPTS: Record<LearningMode, (name: string) => string> = {
  technical: (name) =>
    `请对「${name}」这个技术概念进行深度解读，包括：1) 核心原理 2) 关键设计思想 3) 实际应用场景 4) 常见误区或注意事项。请用简洁清晰的语言，适合学习者阅读。`,
  reading: (name) =>
    `请对「${name}」这个概念进行深度解读，包括：1) 核心观点总结 2) 背后的思维模型 3) 如何应用到日常生活 4) 与其他理念的联系。请用通俗易懂的语言，带有启发性。`,
};

function DeepTab({ concept, mode }: { concept: ConceptDetail; mode: LearningMode }) {
  const [showChat, setShowChat] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisGenerated, setAnalysisGenerated] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Auto-generate deep analysis on mount
  useEffect(() => {
    if (analysisGenerated) return;
    setAnalysisLoading(true);
    setAnalysisGenerated(true);

    abortRef.current = chatStream(
      concept.id,
      DEEP_PROMPTS[mode](concept.name),
      null,
      (token) => {
        setAnalysis((prev) => prev + token);
      },
      () => {
        setAnalysisLoading(false);
      },
      () => {
        setAnalysisLoading(false);
      },
    );

    return () => { abortRef.current?.abort(); };
  }, [concept.id, concept.name, mode, analysisGenerated]);

  return (
    <div className="space-y-6 max-w-3xl">
      {/* AI Deep Analysis (auto-generated) */}
      <section>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Sparkles size={18} className="text-[var(--accent)]" />
          {mode === 'technical' ? 'AI 深度解析' : 'AI 深度解读'}
          {analysisLoading && <Loader2 size={14} className="animate-spin text-[var(--accent)]" />}
        </h2>
        {analysis ? (
          <div className="p-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm text-[var(--text-secondary)]">
            <Markdown>{analysis}</Markdown>
            {analysisLoading && (
              <span className="inline-block w-1.5 h-4 bg-[var(--accent)] ml-0.5 animate-pulse" />
            )}
          </div>
        ) : analysisLoading ? (
          <div className="p-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 size={14} className="animate-spin" />
            正在生成深度解读...
          </div>
        ) : null}
      </section>

      {/* AI Chat */}
      <section>
        <button
          onClick={() => setShowChat(!showChat)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors text-sm"
        >
          {showChat ? '收起对话' : '继续向 AI 提问'}
        </button>
        {showChat && (
          <div className="mt-3 border border-[var(--border)] rounded-lg overflow-hidden">
            <ChatPanel conceptId={concept.id} conceptName={concept.name} />
          </div>
        )}
      </section>

      {/* Quiz / Reflection (auto-trigger) */}
      <QuizSection conceptId={concept.id} conceptName={concept.name} mode={mode} autoGenerate />

      {/* Reading mode: Action Checklist */}
      {mode === 'reading' && <ActionChecklist conceptId={concept.id} />}

      {/* Notes */}
      <NotesEditor conceptId={concept.id} />
    </div>
  );
}
