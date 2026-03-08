export interface GraphNode {
  id: number;
  name: string;
  summary: string;
  importance: number;
  category: string;
  // d3 force properties
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphEdge {
  source: number | GraphNode;
  target: number | GraphNode;
  rel_type: string;
  description: string;
  weight: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface DocumentInfo {
  id: number;
  filename: string;
  file_type: string;
  chunk_count: number;
  processed_chunks: number;
  processing_stage: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error_message?: string;
  created_at: string;
}

export interface SourceExcerpt {
  doc_id: number | null;
  doc_name: string;
  excerpt: string;
}

export interface ConceptDetail {
  id: number;
  name: string;
  summary: string;
  description: string;
  importance: number;
  category: string;
  source_doc_ids: number[];
  source_excerpts: SourceExcerpt[];
  related_concepts: RelatedConcept[];
  created_at: string;
}

export interface RelatedConcept {
  id: number;
  name: string;
  rel_type: string;
  description: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// Learning mode
export type LearningMode = 'technical' | 'reading';

const TECHNICAL_CATEGORIES = ['算法', '数据结构', '架构', '技术', '工具', '模型架构', '编程', '系统', '网络', '数据库'];

export function getLearningMode(category: string): LearningMode {
  return TECHNICAL_CATEGORIES.some((c) => category.includes(c)) ? 'technical' : 'reading';
}

export interface LLMSettings {
  provider: 'openai' | 'anthropic';
  api_key: string;
  base_url: string;
  model: string;
  llm_concurrency: string;
}

export interface DocumentStatusCounts {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

export interface ConceptBrief {
  id: number;
  name: string;
  importance: number;
  category: string;
}

export interface ProjectStats {
  documents: DocumentStatusCounts;
  concept_count: number;
  relationship_count: number;
  categories: Record<string, number>;
  top_concepts: ConceptBrief[];
  recent_documents: DocumentInfo[];
}
