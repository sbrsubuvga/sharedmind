import { getDatabase, closeDatabase } from './db/connection';
import { listMemories } from './tools/list-memories';
import { searchMemory } from './tools/search-memory';
import { saveMemory } from './tools/save-memory';
import { memoryStats } from './tools/memory-stats';
import { exportMemories } from './tools/export-memories';
import { importMemories } from './tools/import-memories';
import { logger } from './utils/logger';
import fs from 'fs';

export function parseCliArgs(args: string[]): { command: string; args: string[]; flags: Record<string, string | boolean> } {
  const command = args[0] || 'start';
  const rest = args.slice(1);
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];

  for (let i = 0; i < rest.length; i++) {
    if (rest[i].startsWith('--')) {
      const key = rest[i].slice(2);
      if (i + 1 < rest.length && !rest[i + 1].startsWith('--')) {
        flags[key] = rest[i + 1];
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(rest[i]);
    }
  }

  return { command, args: positional, flags };
}

export async function runCliCommand(command: string, args: string[], flags: Record<string, string | boolean>): Promise<boolean> {
  // Returns true if the command was handled (don't start server), false if should start server
  getDatabase();

  switch (command) {
    case 'start':
      return false; // Let server start

    case 'list': {
      const result = listMemories({
        limit: flags.limit ? Number(flags.limit) : 20,
        source: flags.source as string | undefined,
        category: flags.category as string | undefined,
        namespace: flags.namespace as string | undefined,
      });

      console.log(`\nMemories (${result.total} total):\n`);
      for (const m of result.data) {
        console.log(`  [${m.id.slice(0, 8)}] ${m.content.slice(0, 80)}${m.content.length > 80 ? '...' : ''}`);
        console.log(`           source: ${m.source} | category: ${m.category} | ${m.created_at}`);
      }
      if (result.total === 0) console.log('  (none)');
      console.log('');
      closeDatabase();
      return true;
    }

    case 'search': {
      const query = args[0];
      if (!query) {
        console.error('Usage: openmemory search "query"');
        closeDatabase();
        return true;
      }

      const results = searchMemory({ query, limit: flags.limit ? Number(flags.limit) : 10 });
      console.log(`\nSearch results for "${query}" (${results.length} found):\n`);
      for (const m of results) {
        console.log(`  [${m.id.slice(0, 8)}] ${m.content.slice(0, 80)}${m.content.length > 80 ? '...' : ''}`);
        console.log(`           source: ${m.source} | ${m.created_at}`);
      }
      if (results.length === 0) console.log('  (none)');
      console.log('');
      closeDatabase();
      return true;
    }

    case 'save': {
      const content = args[0];
      if (!content) {
        console.error('Usage: openmemory save "memory content" [--source cli] [--category general]');
        closeDatabase();
        return true;
      }

      const result = await saveMemory({
        content,
        source: (flags.source as string) || 'cli',
        tags: (flags.tags as string) || '',
        category: (flags.category as any) || 'general',
        namespace: (flags.namespace as string) || 'default',
      });

      console.log(`\nMemory ${result.action}: ${result.memory.id}\n`);
      closeDatabase();
      return true;
    }

    case 'stats': {
      const stats = memoryStats();
      console.log('\nOpenMemory Statistics:');
      console.log(`  Active memories: ${stats.active_memories}`);
      console.log(`  Deleted: ${stats.deleted_memories}`);
      console.log(`  Hidden: ${stats.hidden_memories}`);
      console.log(`  DB size: ${stats.db_size_mb} MB`);
      console.log(`  Expiring soon: ${stats.expiring_soon}`);
      console.log('\n  By source:');
      for (const [k, v] of Object.entries(stats.by_source)) console.log(`    ${k}: ${v}`);
      console.log('\n  By category:');
      for (const [k, v] of Object.entries(stats.by_category)) console.log(`    ${k}: ${v}`);
      console.log('');
      closeDatabase();
      return true;
    }

    case 'export': {
      const format = (flags.format as string) || 'json';
      const result = exportMemories({ format: format as 'json' | 'csv' | 'markdown' });
      // Write to stdout for piping
      process.stdout.write(result.data);
      closeDatabase();
      return true;
    }

    case 'import': {
      const filePath = args[0];
      if (!filePath) {
        console.error('Usage: openmemory import <file.json> [--source import]');
        closeDatabase();
        return true;
      }

      if (!fs.existsSync(filePath)) {
        console.error(`File not found: ${filePath}`);
        closeDatabase();
        return true;
      }

      const data = fs.readFileSync(filePath, 'utf-8');
      const result = await importMemories({ data, source: flags.source as string });
      console.log(`\nImport complete: ${result.imported} imported, ${result.skipped} skipped`);
      if (result.errors.length > 0) {
        console.log('Errors:');
        result.errors.forEach(e => console.log(`  - ${e}`));
      }
      console.log('');
      closeDatabase();
      return true;
    }

    case 'prune': {
      const db = getDatabase();
      const result = db.prepare(
        "DELETE FROM memories WHERE expires_at IS NOT NULL AND expires_at <= datetime('now')"
      ).run();
      console.log(`\nPruned ${result.changes} expired memories.\n`);
      closeDatabase();
      return true;
    }

    case 'reset': {
      if (!flags.confirm) {
        console.error('WARNING: This will delete ALL memories permanently.');
        console.error('Run with --confirm to proceed: openmemory reset --confirm');
        closeDatabase();
        return true;
      }

      const db = getDatabase();
      db.prepare('DELETE FROM memories').run();
      db.prepare('DELETE FROM memory_relations').run();
      db.prepare('DELETE FROM access_logs').run();
      console.log('\nAll memories deleted.\n');
      closeDatabase();
      return true;
    }

    case 'help':
    default:
      console.log(`
OpenMemory — Universal AI Memory Layer (v2.0.0)

Usage: openmemory <command> [options]

Commands:
  start                Start MCP + HTTP server (default)
  list                 List recent memories
  search "query"       Full-text search
  save "content"       Quick save from terminal
  stats                Show memory statistics
  export               Export memories (--format json|csv|markdown)
  import <file.json>   Import memories from JSON file
  prune                Remove expired memories
  reset --confirm      Delete all memories
  help                 Show this help

Options:
  --network            Enable LAN access (bind to 0.0.0.0)
  --port <number>      HTTP port (default: 3838)
  --source <name>      Filter/tag by source
  --category <name>    Filter/tag by category
  --namespace <name>   Filter/tag by namespace
  --format <type>      Export format: json, csv, markdown
  --limit <number>     Limit results
`);
      closeDatabase();
      return true;
  }
}
