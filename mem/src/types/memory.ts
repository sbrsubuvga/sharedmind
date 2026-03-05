export type MemoryCategory =
  | 'user_preference'
  | 'implementation'
  | 'troubleshooting'
  | 'component_context'
  | 'project_overview'
  | 'incident_rca'
  | 'general';

export interface Memory {
  id: string;
  content: string;
  source: string;
  tags: string;
  metadata: string;
  category: MemoryCategory;
  namespace: string;
  embedding: Buffer | null;
  is_visible: number;
  version: number;
  importance: number;
  is_pinned: number;
  access_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  expires_at: string | null;
}

export interface MemoryWithScore extends Memory {
  similarity_score: number;
}

export interface SaveMemoryInput {
  content: string;
  source: string;
  tags?: string;
  metadata?: string;
  category?: MemoryCategory;
  namespace?: string;
  ttl?: string;
}

export interface UpdateMemoryInput {
  id: string;
  content?: string;
  tags?: string;
  metadata?: string;
  category?: MemoryCategory;
  namespace?: string;
}

export interface DeleteMemoryInput {
  id: string;
  permanent?: boolean;
}

export interface ListMemoriesInput {
  page?: number;
  limit?: number;
  source?: string;
  category?: string;
  namespace?: string;
  include_hidden?: boolean;
}

export interface SearchMemoryInput {
  query: string;
  source?: string;
  limit?: number;
}

export interface SearchSemanticInput {
  query: string;
  source?: string;
  category?: string;
  namespace?: string;
  limit?: number;
  threshold?: number;
}

export interface SearchByDateInput {
  start_date: string;
  end_date: string;
  source?: string;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface DeduplicationResult {
  action: 'created' | 'duplicate_found' | 'related_found';
  memory: Memory;
  related_memory_id?: string;
  similarity_score?: number;
}

export interface MemoryRelation {
  id: string;
  memory_id: string;
  related_memory_id: string;
  relation_type: 'similar' | 'duplicate' | 'updated';
  similarity_score: number;
  created_at: string;
}

export interface PinMemoryInput {
  id: string;
  pin?: boolean;
  importance?: number;
}

export interface BatchOperationInput {
  action: 'delete' | 'update' | 'tag';
  ids?: string[];
  source?: string;
  category?: string;
  namespace?: string;
  updates?: {
    category?: MemoryCategory;
    namespace?: string;
    tags?: string;
  };
  add_tags?: string;
  remove_tags?: string;
}

export interface SmartRetrieveInput {
  query: string;
  max_tokens?: number;
  strategy?: 'relevance' | 'recency' | 'importance';
  source?: string;
  category?: string;
  namespace?: string;
}

export interface SmartRetrieveResult {
  memories: MemoryWithScore[];
  total_tokens: number;
  truncated: boolean;
  strategy: string;
}

export interface BackupInfo {
  id: string;
  filename: string;
  size_bytes: number;
  memory_count: number;
  created_at: string;
}

export interface AnalyticsTrend {
  date: string;
  count: number;
  action?: string;
}

export interface MemoryGraphNode {
  id: string;
  content: string;
  source: string;
  category: string;
  importance: number;
  is_pinned: boolean;
}

export interface MemoryGraphEdge {
  source: string;
  target: string;
  relation_type: string;
  similarity_score: number;
}

export interface MemoryGraph {
  nodes: MemoryGraphNode[];
  edges: MemoryGraphEdge[];
}
