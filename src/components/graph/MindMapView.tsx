import { useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { hierarchy, tree } from 'd3-hierarchy';
import { zoom, zoomIdentity } from 'd3-zoom';
import { select } from 'd3-selection';
import { useGraphStore } from '../../stores/graphStore';
import { useGraphSettings } from '../../stores/graphSettingsStore';
import type { GraphNode } from '../../types';

interface TreeNode {
  name: string;
  id?: number;
  importance?: number;
  category?: string;
  isCategory?: boolean;
  children?: TreeNode[];
}

/** Read a CSS variable value at runtime */
function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Build a category-grouped tree from flat graph nodes */
function buildTree(nodes: GraphNode[]): TreeNode {
  const grouped = new Map<string, GraphNode[]>();
  for (const n of nodes) {
    const cat = n.category || '未分类';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(n);
  }

  const children: TreeNode[] = [];
  for (const [cat, items] of grouped) {
    // Sort concepts by importance desc
    const sorted = [...items].sort((a, b) => b.importance - a.importance);
    children.push({
      name: cat,
      isCategory: true,
      children: sorted.map((n) => ({
        name: n.name,
        id: n.id,
        importance: n.importance,
        category: n.category,
      })),
    });
  }

  // Sort categories by total concept count desc
  children.sort((a, b) => (b.children?.length ?? 0) - (a.children?.length ?? 0));

  return { name: '知识图谱', children };
}

interface MindMapViewProps {
  /** When true, all concept clicks navigate to /concept/:id */
  alwaysNavigate?: boolean;
  /** Concept ID to highlight (e.g. currently viewed concept) */
  activeConceptId?: number;
}

export default function MindMapView({ alwaysNavigate, activeConceptId }: MindMapViewProps) {
  const { nodes, edges, searchQuery, selectedConceptId, setSelectedConceptId } = useGraphStore();
  const gs = useGraphSettings();
  const navigate = useNavigate();
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Highlight: activeConceptId (prop) takes precedence over selectedConceptId (store)
  const highlightId = activeConceptId ?? selectedConceptId;

  // Set of concept IDs that have at least one edge
  const connectedIds = useMemo(() => {
    const ids = new Set<number>();
    for (const e of edges) {
      const sid = typeof e.source === 'object' ? e.source.id : e.source;
      const tid = typeof e.target === 'object' ? e.target.id : e.target;
      ids.add(sid);
      ids.add(tid);
    }
    return ids;
  }, [edges]);

  // Keep values in refs so d3 click handlers always see the latest
  const navigateRef = useRef(navigate);
  useEffect(() => { navigateRef.current = navigate; }, [navigate]);
  const connectedIdsRef = useRef(connectedIds);
  useEffect(() => { connectedIdsRef.current = connectedIds; }, [connectedIds]);
  const alwaysNavigateRef = useRef(alwaysNavigate);
  useEffect(() => { alwaysNavigateRef.current = alwaysNavigate; }, [alwaysNavigate]);

  // Filter by search query
  const filteredNodes = useMemo(() => {
    if (!searchQuery) return nodes;
    const q = searchQuery.toLowerCase();
    return nodes.filter(
      (n) => n.name.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q),
    );
  }, [nodes, searchQuery]);

  const treeData = useMemo(() => buildTree(filteredNodes), [filteredNodes]);

  const nodeColor = gs.nodeColor || '#4a6cf7';

  // Category color palette
  const categoryColors = useMemo(() => {
    const palette = [
      '#4a6cf7', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6',
      '#ec4899', '#06b6d4', '#f97316', '#6366f1', '#14b8a6',
    ];
    const map = new Map<string, string>();
    const root = hierarchy(treeData);
    root.children?.forEach((cat, i) => {
      map.set(cat.data.name, palette[i % palette.length]);
    });
    return map;
  }, [treeData]);

  const render = useCallback(() => {
    const svg = svgRef.current;
    const g = gRef.current;
    const container = containerRef.current;
    if (!svg || !g || !container) return;

    const { width, height } = container.getBoundingClientRect();
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));

    // Build hierarchy & tree layout
    const root = hierarchy(treeData);
    const nodeCount = root.descendants().length;
    const treeHeight = Math.max(nodeCount * 28, height - 80);
    const treeWidth = Math.max(width - 300, 400);

    const treeLayout = tree<TreeNode>().size([treeHeight, treeWidth]);
    treeLayout(root);

    // Theme colors
    const textPrimary = cssVar('--text-primary') || '#475569';
    const textSecondary = cssVar('--text-secondary') || '#64748b';
    const textMuted = cssVar('--text-muted') || '#94a3b8';
    const border = cssVar('--border') || '#cbd5e1';

    const gSel = select(g);
    gSel.selectAll('*').remove();

    // Links
    gSel
      .selectAll('path.link')
      .data(root.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('fill', 'none')
      .attr('stroke', border)
      .attr('stroke-opacity', 0.5)
      .attr('stroke-width', 1.5)
      .attr(
        'd',
        (d: any) =>
          `M${d.source.y + 100},${d.source.x}C${(d.source.y + d.target.y) / 2 + 100},${d.source.x} ${(d.source.y + d.target.y) / 2 + 100},${d.target.x} ${d.target.y + 100},${d.target.x}`,
      );

    // Nodes
    const nodeGroup = gSel
      .selectAll('g.node')
      .data(root.descendants())
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', (d: any) => `translate(${d.y + 100},${d.x})`);

    // Node circles
    nodeGroup
      .append('circle')
      .attr('r', (d: any) => {
        if (d.depth === 0) return 10;
        if (d.data.isCategory) return 7;
        const imp = d.data.importance ?? 0.5;
        return gs.nodeBaseSize + imp * gs.nodeScale * 0.6;
      })
      .attr('fill', (d: any) => {
        if (d.depth === 0) return nodeColor;
        if (d.data.isCategory) return categoryColors.get(d.data.name) || nodeColor;
        // Use parent category color
        const catName = d.parent?.data?.name;
        return catName ? (categoryColors.get(catName) || nodeColor) : nodeColor;
      })
      .attr('stroke', (d: any) => {
        if (d.data.id === highlightId) return nodeColor;
        return 'white';
      })
      .attr('stroke-width', (d: any) => (d.data.id === highlightId ? 2.5 : 1.5))
      .attr('opacity', (d: any) => {
        if (d.depth === 0 || d.data.isCategory) return 1;
        return 0.85;
      })
      .style('cursor', (d: any) => (d.data.id ? 'pointer' : d.data.isCategory ? 'default' : 'default'))
      .on('click', (_event: any, d: any) => {
        if (d.data.id) {
          if (alwaysNavigateRef.current) {
            navigateRef.current(`/concept/${d.data.id}`);
          } else if (connectedIdsRef.current.has(d.data.id)) {
            setSelectedConceptId(d.data.id === highlightId ? null : d.data.id);
          } else {
            navigateRef.current(`/concept/${d.data.id}`);
          }
        }
      });

    // Selection ring for selected concept
    nodeGroup
      .filter((d: any) => d.data.id === highlightId)
      .append('circle')
      .attr('r', (d: any) => {
        const imp = d.data.importance ?? 0.5;
        return gs.nodeBaseSize + imp * gs.nodeScale * 0.6 + 5;
      })
      .attr('fill', 'none')
      .attr('stroke', nodeColor)
      .attr('stroke-opacity', 0.3)
      .attr('stroke-width', 2);

    // Labels
    nodeGroup
      .append('text')
      .attr('dy', (d: any) => (d.children ? '-1em' : '0.35em'))
      .attr('x', (d: any) => {
        if (d.depth === 0) return 16;
        if (d.data.isCategory) return 12;
        return d.children ? -10 : 12;
      })
      .attr('text-anchor', (d: any) => {
        if (d.depth === 0) return 'start';
        return d.children ? 'end' : 'start';
      })
      .attr('font-size', (d: any) => {
        if (d.depth === 0) return '14px';
        if (d.data.isCategory) return '12px';
        return '11px';
      })
      .attr('font-weight', (d: any) => (d.depth <= 1 ? '600' : '400'))
      .attr('fill', (d: any) => {
        if (d.depth === 0) return textPrimary;
        if (d.data.isCategory) return textSecondary;
        return d.data.id === highlightId ? nodeColor : textSecondary;
      })
      .style('cursor', (d: any) => (d.data.id ? 'pointer' : 'default'))
      .text((d: any) => d.data.name)
      .on('click', (_event: any, d: any) => {
        if (d.data.id) {
          if (alwaysNavigateRef.current) {
            navigateRef.current(`/concept/${d.data.id}`);
          } else if (connectedIdsRef.current.has(d.data.id)) {
            setSelectedConceptId(d.data.id === highlightId ? null : d.data.id);
          } else {
            navigateRef.current(`/concept/${d.data.id}`);
          }
        }
      });

    // Importance badges for leaf nodes
    nodeGroup
      .filter((d: any) => d.data.importance !== undefined && !d.data.isCategory && d.depth > 0)
      .append('text')
      .attr('dy', '0.35em')
      .attr('x', (d: any) => {
        const label = d.data.name;
        return 12 + label.length * 7 + 8;
      })
      .attr('font-size', '9px')
      .attr('fill', textMuted)
      .text((d: any) => `${Math.round((d.data.importance ?? 0) * 100)}%`);
  }, [treeData, highlightId, nodeColor, gs, categoryColors, setSelectedConceptId]);

  // Setup zoom
  useEffect(() => {
    const svg = svgRef.current;
    const g = gRef.current;
    if (!svg || !g) return;

    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 3])
      .on('zoom', (event) => {
        select(g).attr('transform', event.transform.toString());
      });

    const svgSel = select(svg);
    svgSel.call(zoomBehavior);

    // Initial centering
    const container = containerRef.current;
    if (container) {
      const { height } = container.getBoundingClientRect();
      svgSel.call(
        zoomBehavior.transform,
        zoomIdentity.translate(20, height / 2 - 100).scale(0.85),
      );
    }

    return () => {
      svgSel.on('.zoom', null);
    };
  }, []);

  // Re-render on data change
  useEffect(() => {
    render();
  }, [render]);

  // Re-render on resize
  useEffect(() => {
    const observer = new ResizeObserver(() => render());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [render]);

  if (filteredNodes.length === 0) {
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
    <div ref={containerRef} className="w-full h-full relative">
      <svg ref={svgRef} className="w-full h-full">
        <g ref={gRef} />
      </svg>

      {/* Node count */}
      <div className="absolute bottom-4 left-4 z-10 px-2.5 py-1.5 rounded-md bg-[var(--bg-primary)]/70 backdrop-blur text-[10px] text-[var(--text-muted)] border border-[var(--border)]">
        {filteredNodes.length} 个概念 · {new Set(filteredNodes.map((n) => n.category || '未分类')).size} 个分类
      </div>
    </div>
  );
}
