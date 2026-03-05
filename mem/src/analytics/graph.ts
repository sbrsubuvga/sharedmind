import { getDatabase } from '../db/connection';
import { MemoryGraph, MemoryGraphNode, MemoryGraphEdge } from '../types/memory';

export function getMemoryGraph(memoryId?: string, depth: number = 2): MemoryGraph {
  const db = getDatabase();
  const nodes = new Map<string, MemoryGraphNode>();
  const edges: MemoryGraphEdge[] = [];

  if (memoryId) {
    // Build graph starting from a specific memory
    buildGraphFromNode(db, memoryId, depth, nodes, edges, new Set());
  } else {
    // Return overview graph of all related memories (limited to 100 nodes)
    const relations = db.prepare(`
      SELECT mr.*,
        m1.content as source_content, m1.source as source_source, m1.category as source_category,
        m1.importance as source_importance, m1.is_pinned as source_pinned,
        m2.content as target_content, m2.source as target_source, m2.category as target_category,
        m2.importance as target_importance, m2.is_pinned as target_pinned
      FROM memory_relations mr
      JOIN memories m1 ON mr.memory_id = m1.id AND m1.deleted_at IS NULL
      JOIN memories m2 ON mr.related_memory_id = m2.id AND m2.deleted_at IS NULL
      ORDER BY mr.similarity_score DESC
      LIMIT 200
    `).all() as Array<Record<string, unknown>>;

    for (const rel of relations) {
      const sourceId = rel.memory_id as string;
      const targetId = rel.related_memory_id as string;

      if (!nodes.has(sourceId)) {
        nodes.set(sourceId, {
          id: sourceId,
          content: truncate(rel.source_content as string, 80),
          source: rel.source_source as string,
          category: rel.source_category as string,
          importance: rel.source_importance as number,
          is_pinned: !!(rel.source_pinned as number),
        });
      }

      if (!nodes.has(targetId)) {
        nodes.set(targetId, {
          id: targetId,
          content: truncate(rel.target_content as string, 80),
          source: rel.target_source as string,
          category: rel.target_category as string,
          importance: rel.target_importance as number,
          is_pinned: !!(rel.target_pinned as number),
        });
      }

      edges.push({
        source: sourceId,
        target: targetId,
        relation_type: rel.relation_type as string,
        similarity_score: rel.similarity_score as number,
      });

      if (nodes.size >= 100) break;
    }
  }

  return {
    nodes: Array.from(nodes.values()),
    edges,
  };
}

function buildGraphFromNode(
  db: ReturnType<typeof getDatabase>,
  nodeId: string,
  depth: number,
  nodes: Map<string, MemoryGraphNode>,
  edges: MemoryGraphEdge[],
  visited: Set<string>
): void {
  if (depth <= 0 || visited.has(nodeId) || nodes.size >= 100) return;
  visited.add(nodeId);

  // Add this node
  const memory = db.prepare(
    'SELECT id, content, source, category, importance, is_pinned FROM memories WHERE id = ? AND deleted_at IS NULL'
  ).get(nodeId) as { id: string; content: string; source: string; category: string; importance: number; is_pinned: number } | undefined;

  if (!memory) return;

  nodes.set(nodeId, {
    id: memory.id,
    content: truncate(memory.content, 80),
    source: memory.source,
    category: memory.category,
    importance: memory.importance,
    is_pinned: !!memory.is_pinned,
  });

  // Find related memories
  const relations = db.prepare(`
    SELECT related_memory_id as target, relation_type, similarity_score
    FROM memory_relations WHERE memory_id = ?
    UNION
    SELECT memory_id as target, relation_type, similarity_score
    FROM memory_relations WHERE related_memory_id = ?
  `).all(nodeId, nodeId) as Array<{ target: string; relation_type: string; similarity_score: number }>;

  for (const rel of relations) {
    edges.push({
      source: nodeId,
      target: rel.target,
      relation_type: rel.relation_type,
      similarity_score: rel.similarity_score,
    });

    // Recurse into related nodes
    buildGraphFromNode(db, rel.target, depth - 1, nodes, edges, visited);
  }
}

function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}
