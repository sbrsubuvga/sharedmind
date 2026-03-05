import { getDatabase } from '../db/connection';
import { SmartRetrieveInput, SmartRetrieveResult, Memory, MemoryWithScore } from '../types/memory';
import { searchSemantic } from './search-semantic';
import { incrementAccessCount } from './pin-memory';
import { logger } from '../utils/logger';

// Approximate token count (4 chars ~ 1 token for English text)
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export async function smartRetrieve(input: SmartRetrieveInput): Promise<SmartRetrieveResult> {
  const maxTokens = input.max_tokens || 4000;
  const strategy = input.strategy || 'relevance';

  // Step 1: Get candidate memories via semantic search (fetch more than needed)
  const candidates = await searchSemantic({
    query: input.query,
    source: input.source,
    category: input.category,
    namespace: input.namespace,
    limit: 50,
    threshold: 0.3,
  });

  if (candidates.length === 0) {
    // Fallback: try keyword search
    const db = getDatabase();
    const fallback = db.prepare(`
      SELECT * FROM memories
      WHERE deleted_at IS NULL AND is_visible = 1
      ORDER BY importance DESC, access_count DESC, created_at DESC
      LIMIT 20
    `).all() as Memory[];

    const asScored = fallback.map(m => ({ ...m, similarity_score: 0.5 } as MemoryWithScore));
    return fitToTokenBudget(asScored, maxTokens, strategy);
  }

  // Step 2: Re-rank by strategy
  const ranked = rankByStrategy(candidates, strategy);

  // Step 3: Fit within token budget
  return fitToTokenBudget(ranked, maxTokens, strategy);
}

function rankByStrategy(memories: MemoryWithScore[], strategy: string): MemoryWithScore[] {
  const sorted = [...memories];

  switch (strategy) {
    case 'recency':
      sorted.sort((a, b) => {
        const timeA = new Date(a.created_at).getTime();
        const timeB = new Date(b.created_at).getTime();
        return timeB - timeA; // newest first
      });
      break;

    case 'importance':
      sorted.sort((a, b) => {
        // Pinned first, then by importance, then by access count
        if (a.is_pinned !== b.is_pinned) return b.is_pinned - a.is_pinned;
        if (Math.abs(a.importance - b.importance) > 0.01) return b.importance - a.importance;
        return b.access_count - a.access_count;
      });
      break;

    case 'relevance':
    default:
      // Already sorted by similarity score from semantic search
      // Boost pinned and high-importance memories slightly
      sorted.sort((a, b) => {
        const scoreA = a.similarity_score + (a.is_pinned ? 0.1 : 0) + (a.importance * 0.1);
        const scoreB = b.similarity_score + (b.is_pinned ? 0.1 : 0) + (b.importance * 0.1);
        return scoreB - scoreA;
      });
      break;
  }

  return sorted;
}

function fitToTokenBudget(
  memories: MemoryWithScore[],
  maxTokens: number,
  strategy: string
): SmartRetrieveResult {
  const selected: MemoryWithScore[] = [];
  let totalTokens = 0;
  let truncated = false;

  for (const memory of memories) {
    const memTokens = estimateTokens(memory.content);

    if (totalTokens + memTokens > maxTokens) {
      truncated = true;
      // Try to fit partial content if it's the first one and nothing selected yet
      if (selected.length === 0 && memTokens > 0) {
        const maxChars = maxTokens * 4;
        const truncatedMemory = {
          ...memory,
          content: memory.content.slice(0, maxChars) + '...',
        };
        selected.push(truncatedMemory);
        totalTokens += estimateTokens(truncatedMemory.content);
      }
      break;
    }

    selected.push(memory);
    totalTokens += memTokens;

    // Track access for importance scoring
    incrementAccessCount(memory.id);
  }

  logger.info(`Smart retrieve: ${selected.length} memories, ${totalTokens} tokens, strategy=${strategy}`);

  return {
    memories: selected,
    total_tokens: totalTokens,
    truncated,
    strategy,
  };
}
