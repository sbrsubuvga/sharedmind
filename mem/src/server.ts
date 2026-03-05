import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { saveMemory } from './tools/save-memory';
import { updateMemory } from './tools/update-memory';
import { deleteMemory } from './tools/delete-memory';
import { listMemories } from './tools/list-memories';
import { searchMemory } from './tools/search-memory';
import { searchSemantic } from './tools/search-semantic';
import { searchByDate } from './tools/search-by-date';
import { memoryStats } from './tools/memory-stats';
import { exportMemories } from './tools/export-memories';
import { importMemories } from './tools/import-memories';
import { pinMemory } from './tools/pin-memory';
import { batchOperations } from './tools/batch-operations';
import { smartRetrieve } from './tools/smart-retrieve';
import { logger } from './utils/logger';

export function createServer(): McpServer {
  const server = new McpServer({
    name: 'openmemory',
    version: '3.0.0',
  });

  // Tool: save_memory
  server.tool(
    'save_memory',
    'Save a new memory entry with auto-deduplication and semantic embedding',
    {
      content: z.string().describe('The memory content to save'),
      source: z.string().describe('The LLM or agent saving this memory (e.g., claude, chatgpt, copilot, cursor)'),
      tags: z.string().optional().describe("Optional comma-separated tags (e.g., 'project, preference, fact')"),
      metadata: z.string().optional().describe('Optional JSON string for additional metadata'),
      category: z.enum([
        'user_preference', 'implementation', 'troubleshooting',
        'component_context', 'project_overview', 'incident_rca', 'general'
      ]).optional().describe('Memory category (default: general)'),
      namespace: z.string().optional().describe("Memory namespace for project scoping (default: 'default')"),
      ttl: z.string().optional().describe("Time-to-live: '1h', '6h', '24h', '7d', '30d', or 'never' (default: never)"),
    },
    async (args) => {
      try {
        const result = await saveMemory(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('save_memory failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error saving memory: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: update_memory
  server.tool(
    'update_memory',
    'Update an existing memory (content, tags, category, namespace, metadata). Increments version automatically.',
    {
      id: z.string().describe('The UUID of the memory to update'),
      content: z.string().optional().describe('New content (keeps existing if not provided)'),
      tags: z.string().optional().describe('New comma-separated tags'),
      metadata: z.string().optional().describe('New metadata JSON string'),
      category: z.enum([
        'user_preference', 'implementation', 'troubleshooting',
        'component_context', 'project_overview', 'incident_rca', 'general'
      ]).optional().describe('New category'),
      namespace: z.string().optional().describe('New namespace'),
    },
    async (args) => {
      try {
        const result = await updateMemory(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('update_memory failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error updating memory: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: delete_memory
  server.tool(
    'delete_memory',
    'Delete a memory by its ID (soft delete by default, recoverable for 30 days)',
    {
      id: z.string().describe('The UUID of the memory to delete'),
      permanent: z.boolean().optional().describe('If true, permanently deletes (not recoverable). Default: false (soft delete)'),
    },
    async (args) => {
      try {
        const result = deleteMemory(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('delete_memory failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error deleting memory: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: list_memories
  server.tool(
    'list_memories',
    'List all available memories with filtering by source, category, and namespace',
    {
      page: z.number().optional().describe('Page number (default: 1)'),
      limit: z.number().optional().describe('Number of memories per page (default: 20, max: 100)'),
      source: z.string().optional().describe('Filter by source LLM/agent'),
      category: z.string().optional().describe('Filter by category'),
      namespace: z.string().optional().describe('Filter by namespace'),
      include_hidden: z.boolean().optional().describe('Include hidden memories (default: false)'),
    },
    async (args) => {
      try {
        const result = listMemories(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('list_memories failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error listing memories: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: search_memory
  server.tool(
    'search_memory',
    'Search memories by keyword using full-text search (FTS5)',
    {
      query: z.string().describe('Text to search for in memory content'),
      source: z.string().optional().describe('Filter by source LLM/agent'),
      limit: z.number().optional().describe('Max results to return (default: 10)'),
    },
    async (args) => {
      try {
        const results = searchMemory(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }],
        };
      } catch (error) {
        logger.error('search_memory failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error searching memories: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: search_semantic
  server.tool(
    'search_semantic',
    'Semantic search — finds memories by meaning, not just keywords. Uses local AI embeddings.',
    {
      query: z.string().describe('Natural language query (e.g., "coding preferences" will match "I like TypeScript")'),
      source: z.string().optional().describe('Filter by source LLM/agent'),
      category: z.string().optional().describe('Filter by category'),
      namespace: z.string().optional().describe('Filter by namespace'),
      limit: z.number().optional().describe('Max results to return (default: 10)'),
      threshold: z.number().optional().describe('Minimum similarity score 0-1 (default: 0.5)'),
    },
    async (args) => {
      try {
        const results = await searchSemantic(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }],
        };
      } catch (error) {
        logger.error('search_semantic failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error in semantic search: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: search_by_date
  server.tool(
    'search_by_date',
    'Search memories within a date range',
    {
      start_date: z.string().describe("Start date in ISO format (e.g., '2025-01-01')"),
      end_date: z.string().describe("End date in ISO format (e.g., '2025-12-31')"),
      source: z.string().optional().describe('Filter by source LLM/agent'),
      limit: z.number().optional().describe('Max results to return (default: 20)'),
    },
    async (args) => {
      try {
        const results = searchByDate(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }],
        };
      } catch (error) {
        logger.error('search_by_date failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error searching by date: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: memory_stats
  server.tool(
    'memory_stats',
    'Get memory statistics — counts by source, category, namespace, DB size, expiring soon',
    {},
    async () => {
      try {
        const stats = memoryStats();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(stats, null, 2) }],
        };
      } catch (error) {
        logger.error('memory_stats failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error getting stats: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: export_memories
  server.tool(
    'export_memories',
    'Export all memories as JSON, CSV, or Markdown',
    {
      format: z.enum(['json', 'csv', 'markdown']).optional().describe("Export format (default: 'json')"),
      source: z.string().optional().describe('Filter by source'),
      category: z.string().optional().describe('Filter by category'),
      namespace: z.string().optional().describe('Filter by namespace'),
    },
    async (args) => {
      try {
        const result = exportMemories(args);
        return {
          content: [{ type: 'text' as const, text: result.data }],
        };
      } catch (error) {
        logger.error('export_memories failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error exporting: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: import_memories
  server.tool(
    'import_memories',
    'Import memories from a JSON array string',
    {
      data: z.string().describe('JSON string containing array of memory objects [{content, source, tags, category, namespace}]'),
      source: z.string().optional().describe('Override source for all imported memories'),
    },
    async (args) => {
      try {
        const result = await importMemories(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('import_memories failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error importing: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: pin_memory
  server.tool(
    'pin_memory',
    'Pin/unpin a memory and set importance score (0-1). Pinned memories are prioritized and exempt from TTL cleanup.',
    {
      id: z.string().describe('The UUID of the memory to pin/unpin'),
      pin: z.boolean().optional().describe('true to pin, false to unpin. Omit to toggle.'),
      importance: z.number().optional().describe('Importance score 0.0-1.0 (default: keeps current)'),
    },
    async (args) => {
      try {
        const result = pinMemory(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('pin_memory failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error pinning memory: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: batch_operations
  server.tool(
    'batch_operations',
    'Bulk operations on memories: batch delete, update category/namespace/tags, or add/remove tags across multiple memories.',
    {
      action: z.enum(['delete', 'update', 'tag']).describe("Action: 'delete', 'update', or 'tag'"),
      ids: z.array(z.string()).optional().describe('Specific memory IDs to target'),
      source: z.string().optional().describe('Filter by source (when ids not provided)'),
      category: z.string().optional().describe('Filter by category (when ids not provided)'),
      namespace: z.string().optional().describe('Filter by namespace (when ids not provided)'),
      updates: z.object({
        category: z.string().optional(),
        namespace: z.string().optional(),
        tags: z.string().optional(),
      }).optional().describe('Fields to update (for "update" action)'),
      add_tags: z.string().optional().describe('Comma-separated tags to add (for "tag" action)'),
      remove_tags: z.string().optional().describe('Comma-separated tags to remove (for "tag" action)'),
    },
    async (args) => {
      try {
        const result = batchOperations(args as any);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('batch_operations failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error in batch operation: ${error}` }],
          isError: true,
        };
      }
    }
  );

  // Tool: smart_retrieve
  server.tool(
    'smart_retrieve',
    'Context-optimized memory retrieval. Fetches the most relevant memories that fit within a token budget for LLM context windows.',
    {
      query: z.string().describe('Natural language query describing what context you need'),
      max_tokens: z.number().optional().describe('Maximum token budget (default: 4000)'),
      strategy: z.enum(['relevance', 'recency', 'importance']).optional().describe("Ranking strategy (default: 'relevance')"),
      source: z.string().optional().describe('Filter by source'),
      category: z.string().optional().describe('Filter by category'),
      namespace: z.string().optional().describe('Filter by namespace'),
    },
    async (args) => {
      try {
        const result = await smartRetrieve(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        logger.error('smart_retrieve failed', error);
        return {
          content: [{ type: 'text' as const, text: `Error in smart retrieval: ${error}` }],
          isError: true,
        };
      }
    }
  );

  return server;
}
