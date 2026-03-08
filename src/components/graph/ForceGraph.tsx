import { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useNavigate } from 'react-router-dom';
import { useGraphStore } from '../../stores/graphStore';
import { useGraphSettings } from '../../stores/graphSettingsStore';

// Read a CSS variable value at runtime
function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function getThemeColors() {
  const accent = cssVar('--accent') || '#4a6cf7';
  const textPrimary = cssVar('--text-primary') || '#475569';
  const textMuted = cssVar('--text-muted') || '#94a3b8';
  const border = cssVar('--border') || '#cbd5e1';
  const bgPrimary = cssVar('--bg-primary') || '#ffffff';
  return { accent, textPrimary, textMuted, border, bgPrimary };
}

export default function ForceGraphView() {
  const { nodes, edges, searchQuery } = useGraphStore();
  const navigate = useNavigate();
  const fgRef = useRef<any>(null);
  const [hoveredNode, setHoveredNode] = useState<any>(null);
  const themeRef = useRef(getThemeColors());

  // Refresh theme colors when system preference changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => { themeRef.current = getThemeColors(); };
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const graphData = useMemo(() => {
    let filteredNodes = nodes;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filteredNodes = nodes.filter(
        (n) => n.name.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q)
      );
    }
    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    const filteredEdges = edges.filter((e) => {
      const sid = typeof e.source === 'object' ? e.source.id : e.source;
      const tid = typeof e.target === 'object' ? e.target.id : e.target;
      return nodeIds.has(sid) && nodeIds.has(tid);
    });
    return {
      nodes: filteredNodes.map((n) => ({ ...n })),
      links: filteredEdges.map((e) => ({
        source: typeof e.source === 'object' ? e.source.id : e.source,
        target: typeof e.target === 'object' ? e.target.id : e.target,
        rel_type: e.rel_type,
        description: e.description,
        weight: e.weight,
      })),
    };
  }, [nodes, edges, searchQuery]);

  // Neighbor lookup for hover highlighting
  const neighborMap = useMemo(() => {
    const map = new Map<number, Set<number>>();
    graphData.links.forEach((link: any) => {
      const sid = typeof link.source === 'object' ? link.source.id : link.source;
      const tid = typeof link.target === 'object' ? link.target.id : link.target;
      if (!map.has(sid)) map.set(sid, new Set());
      if (!map.has(tid)) map.set(tid, new Set());
      map.get(sid)!.add(tid);
      map.get(tid)!.add(sid);
    });
    return map;
  }, [graphData]);

  // ── Force configuration ──────────────────────────────────
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    fg.d3Force('charge')?.strength(-80);
    fg.d3Force('link')?.distance((link: any) => {
      const w = link.weight || 1;
      return 50 + (1 - Math.min(w / 10, 1)) * 80;
    });
    fg.d3Force('center')?.strength(0.03);
  }, [graphData]);

  const handleNodeClick = useCallback((node: any) => {
    navigate(`/concept/${node.id}`);
  }, [navigate]);

  const handleNodeHover = useCallback((node: any) => {
    setHoveredNode(node || null);
  }, []);

  // ── Read settings ───────────────────────────────────────
  const gs = useGraphSettings();
  // Keep a ref so canvas paint callbacks always see the latest values
  const gsRef = useRef(gs);
  useEffect(() => { gsRef.current = gs; }, [gs]);

  // ── Paint nodes ──────────────────────────────────────────
  const paintNode = useCallback((node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
    const t = themeRef.current;
    const g = gsRef.current;
    const nodeColor = g.nodeColor || t.accent;
    const size = g.nodeBaseSize + node.importance * g.nodeScale;
    const isHovered = hoveredNode?.id === node.id;
    const isNeighbor = neighborMap.get(hoveredNode?.id)?.has(node.id) ?? false;
    const highlighted = !hoveredNode || isHovered || isNeighbor;

    ctx.save();
    ctx.globalAlpha = highlighted ? 1 : 0.2;

    if (isHovered) {
      ctx.shadowColor = nodeColor;
      ctx.shadowBlur = 14;
    }

    // Node circle
    ctx.beginPath();
    ctx.arc(node.x, node.y, size, 0, 2 * Math.PI);
    ctx.fillStyle = nodeColor;
    ctx.fill();

    // Border for contrast
    if (g.nodeBorderWidth > 0) {
      ctx.strokeStyle = t.bgPrimary;
      ctx.lineWidth = g.nodeBorderWidth;
      ctx.stroke();
    }

    // Hover ring
    if (isHovered) {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.strokeStyle = nodeColor;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, size + 4, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // Label
    const worldSize = g.labelSize;
    const screenSize = worldSize * globalScale;
    const fontSize = isHovered ? Math.max(worldSize, 11 / globalScale) : worldSize;
    if (screenSize > 5 || node.importance > 0.7 || isHovered) {
      ctx.font = `${isHovered ? '600 ' : ''}${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = g.labelColor || (highlighted ? t.textPrimary : t.textMuted);
      ctx.fillText(node.name, node.x, node.y + size + 2);
    }

    ctx.restore();
  }, [hoveredNode, neighborMap]);

  // ── Paint links ──────────────────────────────────────────
  const paintLink = useCallback((link: any, ctx: CanvasRenderingContext2D) => {
    const t = themeRef.current;
    const g = gsRef.current;
    const nodeColor = g.nodeColor || t.accent;
    const sid = typeof link.source === 'object' ? link.source.id : link.source;
    const tid = typeof link.target === 'object' ? link.target.id : link.target;
    const highlighted = !hoveredNode || sid === hoveredNode.id || tid === hoveredNode.id;
    const weight = link.weight || 1;

    ctx.save();
    ctx.globalAlpha = highlighted ? g.linkHighlightOpacity : g.linkOpacity;
    ctx.strokeStyle = highlighted && hoveredNode
      ? (g.linkHighlightColor || nodeColor)
      : (g.linkColor || t.border);
    ctx.lineWidth = Math.max(Math.min(weight * 0.5, g.linkMaxWidth), g.linkMinWidth);
    ctx.beginPath();
    ctx.moveTo(link.source.x, link.source.y);
    ctx.lineTo(link.target.x, link.target.y);
    ctx.stroke();
    ctx.restore();
  }, [hoveredNode]);

  if (graphData.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--text-secondary)]">
        <div className="text-center">
          <p className="text-xl mb-2">暂无数据</p>
          <p className="text-sm">上传文档开始构建知识图谱</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <ForceGraph2D
        ref={fgRef}
        graphData={graphData}
        nodeCanvasObject={paintNode}
        nodePointerAreaPaint={(node: any, color: string, ctx: CanvasRenderingContext2D) => {
          const g = gsRef.current;
          const size = g.nodeBaseSize + node.importance * g.nodeScale;
          ctx.beginPath();
          ctx.arc(node.x, node.y, size + 4, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
        }}
        linkCanvasObject={paintLink}
        onNodeClick={handleNodeClick}
        onNodeHover={handleNodeHover}
        nodeLabel={(node: any) => `${node.name}\n${node.summary}`}
        linkLabel={(link: any) => `${link.rel_type}: ${link.description}`}
        backgroundColor="transparent"
        cooldownTime={3000}
        enableNodeDrag={true}
      />

      {/* Node count */}
      <div className="absolute bottom-4 left-4 z-10 px-2.5 py-1.5 rounded-md bg-[var(--bg-primary)]/70 backdrop-blur text-[10px] text-[var(--text-muted)] border border-[var(--border)]">
        {graphData.nodes.length} 个概念 · {graphData.links.length} 个关系
      </div>
    </>
  );
}
