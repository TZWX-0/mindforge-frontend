import { create } from 'zustand';
import type { GraphNode, GraphEdge } from '../types';
import { getGraph } from '../api/client';
import { log } from './logStore';

interface GraphState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  loading: boolean;
  selectedDocId: number | null;
  searchQuery: string;
  selectedConceptId: number | null;
  viewMode: 'graph' | 'mindmap';
  fetchGraph: (docId?: number) => Promise<void>;
  setSelectedDocId: (id: number | null) => void;
  setSearchQuery: (q: string) => void;
  setSelectedConceptId: (id: number | null) => void;
  setViewMode: (mode: 'graph' | 'mindmap') => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  nodes: [],
  edges: [],
  loading: false,
  selectedDocId: null,
  searchQuery: '',
  selectedConceptId: null,
  viewMode: 'mindmap',

  fetchGraph: async (docId) => {
    set({ loading: true });
    try {
      const data = await getGraph(docId);
      set({ nodes: data.nodes, edges: data.edges });
      log.success('图谱加载完成', `${data.nodes.length} 个节点, ${data.edges.length} 条边`);
    } catch (e: any) {
      log.error('图谱加载失败', e.message);
    } finally {
      set({ loading: false });
    }
  },

  setSelectedDocId: (id) => set({ selectedDocId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setSelectedConceptId: (id) => set({ selectedConceptId: id }),
  setViewMode: (mode) => set({ viewMode: mode }),
}));
