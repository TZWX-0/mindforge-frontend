import { useMemo, useCallback, useRef, useEffect } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useNavigate } from 'react-router-dom';
import { X, ExternalLink } from 'lucide-react';
import { useGraphStore } from '../../stores/graphStore';
import { useGraphSettings } from '../../stores/graphSettingsStore';

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export default function RelatedGraphPanel() {
  const navigate = useNavigate();
  const { nodes, edges, selectedConceptId, setSelectedConceptId } = useGraphStore();
  const gs = useGraphSettings();
  const fgRef = useRef<any>(null);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedConceptId),
    [nodes, selectedConceptId],
  );

  // Build subgraph: selected node + direct neighbors
  const subgraph = useMemo(() => {
    if (!selectedConceptId) return { nodes: [], links: [] };

    // Find neighbor IDs
    const neighborIds = new Set<number>();
    const relevantEdges: typeof edges = [];

    for (const e of edges) {
      const sid = typeof e.source === 'object' ? e.source.id : e.source;
      const tid = typeof e.target === 'object' ? e.target.id : e.target;
      if (sid === selectedConceptId) {
        neighborIds.add(tid);
        relevantEdges.push(e);
      } else if (tid === selectedConceptId) {
        neighborIds.add(sid);
        relevantEdges.push(e);
      }
    }

    // Include the selected node itself
    const nodeIds = new Set([selectedConceptId, ...neighborIds]);
    const subNodes = nodes
      .filter((n) => nodeIds.has(n.id))
      .map((n) => ({ ...n }));

    const subLinks = relevantEdges.map((e) => ({
      source: typeof e.source === 'object' ? e.source.id : e.source,
      target: typeof e.target === 'object' ? e.target.id : e.target,
      rel_type: e.rel_type,
      description: e.description,
      weight: e.weight,
    }));

    return { nodes: subNodes, links: subLinks };
  }, [selectedConceptId, nodes, edges]);

  // Configure forces
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    fg.d3Force('charge')?.strength(-120);
    fg.d3Force('link')?.distance(80);
    fg.d3Force('center')?.strength(0.1);
  }, [subgraph]);

  // Center on data change
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg || subgraph.nodes.length === 0) return;
    setTimeout(() => fg.zoomToFit(300, 40), 500);
  }, [subgraph]);

  const nodeColor = gs.nodeColor || '#4a6cf7';

  const paintNode = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const isCenter = node.id === selectedConceptId;
      const size = isCenter
        ? gs.nodeBaseSize + (node.importance ?? 0.5) * gs.nodeScale * 1.2
        : gs.nodeBaseSize + (node.importance ?? 0.5) * gs.nodeScale;

      ctx.save();

      // Glow for center node
      if (isCenter) {
        ctx.shadowColor = nodeColor;
        ctx.shadowBlur = 12;
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
      ctx.fillStyle = nodeColor;
      ctx.fill();

      if (gs.nodeBorderWidth > 0) {
        ctx.strokeStyle = isCenter ? nodeColor : 'white';
        ctx.lineWidth = isCenter ? 2 : gs.nodeBorderWidth;
        ctx.stroke();
      }

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // Label
      const fontSize = isCenter
        ? Math.max(gs.labelSize * 1.2, 12 / globalScale)
        : gs.labelSize;
      if (fontSize * globalScale > 5 || isCenter) {
        ctx.font = `${isCenter ? '600 ' : ''}${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const textPrimary = cssVar('--text-primary') || '#475569';
        ctx.fillStyle = gs.labelColor || textPrimary;
        ctx.fillText(node.name, node.x, node.y + size + 2);
      }

      ctx.restore();
    },
    [selectedConceptId, nodeColor, gs],
  );

  const paintLink = useCallback(
    (link: any, ctx: CanvasRenderingContext2D) => {
      const border = cssVar('--border') || '#cbd5e1';
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = gs.linkColor || border;
      ctx.lineWidth = Math.max(Math.min((link.weight || 1) * 0.5, gs.linkMaxWidth), gs.linkMinWidth);
      ctx.beginPath();
      ctx.moveTo(link.source.x, link.source.y);
      ctx.lineTo(link.target.x, link.target.y);
      ctx.stroke();

      // Draw rel_type label at midpoint
      const mx = (link.source.x + link.target.x) / 2;
      const my = (link.source.y + link.target.y) / 2;
      ctx.font = '9px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = cssVar('--text-muted') || '#94a3b8';
      ctx.fillText(link.rel_type, mx, my);

      ctx.restore();
    },
    [gs],
  );

  const handleSubNodeClick = useCallback(
    (node: any) => {
      if (node.id === selectedConceptId) {
        navigate(`/concept/${node.id}`);
      } else {
        setSelectedConceptId(node.id);
      }
    },
    [selectedConceptId, navigate, setSelectedConceptId],
  );

  if (!selectedConceptId || !selectedNode) return null;

  return (
    <aside className="w-96 border-l border-[var(--border)] bg-[var(--bg-primary)] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[var(--border)] flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold truncate">{selectedNode.name}</h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
            {selectedNode.summary}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-muted)]">
              {selectedNode.category}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              {subgraph.nodes.length - 1} 个关联
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate(`/concept/${selectedConceptId}`)}
            className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--accent)]"
            title="查看详情"
          >
            <ExternalLink size={14} />
          </button>
          <button
            onClick={() => setSelectedConceptId(null)}
            className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="关闭"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Related concepts list */}
      <div className="px-4 py-2 border-b border-[var(--border)]">
        <div className="flex flex-wrap gap-1.5">
          {subgraph.nodes
            .filter((n) => n.id !== selectedConceptId)
            .map((n) => {
              const edge = subgraph.links.find(
                (l) =>
                  (typeof l.source === 'object' ? (l.source as any).id : l.source) === n.id ||
                  (typeof l.target === 'object' ? (l.target as any).id : l.target) === n.id,
              );
              return (
                <button
                  key={n.id}
                  onClick={() => setSelectedConceptId(n.id)}
                  className="text-[10px] px-2 py-1 rounded-md bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors truncate max-w-[140px]"
                  title={`${n.name} (${edge?.rel_type || ''})`}
                >
                  {n.name}
                </button>
              );
            })}
        </div>
      </div>

      {/* Force graph */}
      <div className="flex-1 relative">
        {subgraph.nodes.length > 0 && (
          <ForceGraph2D
            ref={fgRef}
            graphData={subgraph}
            nodeCanvasObject={paintNode}
            nodePointerAreaPaint={(node: any, color: string, ctx: CanvasRenderingContext2D) => {
              const size = gs.nodeBaseSize + (node.importance ?? 0.5) * gs.nodeScale;
              ctx.beginPath();
              ctx.arc(node.x, node.y, size + 4, 0, 2 * Math.PI);
              ctx.fillStyle = color;
              ctx.fill();
            }}
            linkCanvasObject={paintLink}
            onNodeClick={handleSubNodeClick}
            nodeLabel={(node: any) => `${node.name}\n${node.summary}`}
            backgroundColor="transparent"
            cooldownTime={2000}
            enableNodeDrag={true}
          />
        )}
      </div>

      {/* Hint */}
      <div className="px-4 py-2 border-t border-[var(--border)] text-[10px] text-[var(--text-muted)] text-center">
        点击中心节点查看详情 · 点击其他节点切换选中
      </div>
    </aside>
  );
}
