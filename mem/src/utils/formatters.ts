import { Memory } from '../types/memory';

export function toJSON(memories: Memory[]): string {
  // Strip embedding binary from export
  const clean = memories.map(({ embedding, ...rest }) => rest);
  return JSON.stringify(clean, null, 2);
}

export function toCSV(memories: Memory[]): string {
  const headers = ['id', 'content', 'source', 'tags', 'category', 'namespace', 'metadata', 'created_at', 'updated_at'];
  const rows = memories.map((m) =>
    headers.map((h) => {
      const val = String((m as any)[h] || '');
      // Escape CSV values
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    }).join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function toMarkdown(memories: Memory[]): string {
  const lines = ['# OpenMemory Export', '', `Exported: ${new Date().toISOString()}`, `Total: ${memories.length} memories`, ''];

  for (const m of memories) {
    lines.push(`## ${m.id}`);
    lines.push('');
    lines.push(m.content);
    lines.push('');
    lines.push(`- **Source:** ${m.source}`);
    lines.push(`- **Category:** ${m.category}`);
    lines.push(`- **Namespace:** ${m.namespace}`);
    if (m.tags) lines.push(`- **Tags:** ${m.tags}`);
    lines.push(`- **Created:** ${m.created_at}`);
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}
