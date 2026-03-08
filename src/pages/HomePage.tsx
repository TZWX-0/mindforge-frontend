import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, Search, BarChart3, Palette, Network, GitFork } from 'lucide-react';
import ForceGraphView from '../components/graph/ForceGraph';
import MindMapView from '../components/graph/MindMapView';
import RelatedGraphPanel from '../components/graph/RelatedGraphPanel';
import GraphSettingsPanel from '../components/graph/GraphSettingsPanel';
import DocSidebar from '../components/upload/DocSidebar';
import StatusPanel from '../components/dashboard/StatusPanel';
import { useGraphStore } from '../stores/graphStore';

export default function HomePage() {
  const navigate = useNavigate();
  const { fetchGraph, setSearchQuery, selectedConceptId, viewMode, setViewMode, loading } = useGraphStore();
  const [panelOpen, setPanelOpen] = useState(true);
  const [graphSettingsOpen, setGraphSettingsOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);

  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearchQuery(value), 250);
  };

  return (
    <div className="flex h-screen bg-[var(--bg-secondary)]">
      {/* Left: Document Sidebar */}
      <DocSidebar />

      {/* Main: Graph */}
      <div className="flex-1 relative p-3">
        {/* Graph container with rounded corners and shadow */}
        <div className="relative w-full h-full rounded-2xl bg-[var(--bg-primary)] shadow-[0_1px_8px_var(--shadow)] overflow-hidden border border-[var(--border)]">
          {/* Top bar */}
          <div className="absolute top-4 left-4 right-4 z-10 flex items-center gap-3">
            {/* Search */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-primary)]/90 backdrop-blur border border-[var(--border)] flex-1 max-w-xs shadow-sm">
              <Search size={14} className="text-[var(--text-muted)]" />
              <input
                value={localSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="搜索概念..."
                className="bg-transparent text-sm text-[var(--text-primary)] focus:outline-none flex-1 placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="flex-1" />

            {/* View mode toggle */}
            <div className="flex rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--bg-primary)]/90 backdrop-blur shadow-sm">
              <button
                onClick={() => setViewMode('graph')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${
                  viewMode === 'graph'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="图谱模式"
              >
                <Network size={14} />
                图谱
              </button>
              <button
                onClick={() => setViewMode('mindmap')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors ${
                  viewMode === 'mindmap'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="思维导图模式"
              >
                <GitFork size={14} />
                导图
              </button>
            </div>

            {/* Graph settings toggle */}
            <button
              onClick={() => setGraphSettingsOpen(!graphSettingsOpen)}
              className={`p-2 rounded-lg bg-[var(--bg-primary)]/90 backdrop-blur border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-sm ${
                graphSettingsOpen ? 'text-[var(--accent)]' : ''
              }`}
              title="图谱外观"
            >
              <Palette size={18} />
            </button>

            {/* Dashboard toggle */}
            <button
              onClick={() => setPanelOpen(!panelOpen)}
              className={`p-2 rounded-lg bg-[var(--bg-primary)]/90 backdrop-blur border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-sm ${
                panelOpen ? 'text-[var(--accent)]' : ''
              }`}
              title="项目概览"
            >
              <BarChart3 size={18} />
            </button>

            {/* Settings */}
            <button
              onClick={() => navigate('/settings')}
              className="p-2 rounded-lg bg-[var(--bg-primary)]/90 backdrop-blur border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-sm"
            >
              <Settings size={18} />
            </button>
          </div>

          {/* Loading indicator */}
          {loading && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)]/90 shadow-sm border border-[var(--border)] text-xs text-[var(--text-secondary)]">
              加载中...
            </div>
          )}

          {/* Graph settings panel */}
          {graphSettingsOpen && (
            <div className="absolute top-16 right-4 z-20">
              <GraphSettingsPanel />
            </div>
          )}

          {/* Graph / MindMap */}
          {viewMode === 'graph' ? <ForceGraphView /> : <MindMapView />}

          {/* Logo */}
          <div className="absolute bottom-4 right-4 text-xs text-[var(--text-muted)] opacity-40 font-medium">
            MindForge
          </div>
        </div>
      </div>

      {/* Right: Related Graph Panel (mindmap mode) or Status Panel (graph mode) */}
      {viewMode === 'mindmap' && selectedConceptId ? (
        <RelatedGraphPanel />
      ) : (
        <StatusPanel collapsed={!panelOpen} onToggle={() => setPanelOpen(!panelOpen)} />
      )}
    </div>
  );
}
