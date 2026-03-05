import { motion } from 'framer-motion'
import {
  BookOpen, Search, Trash2, List, Calendar, Download, Upload,
  Brain, Pin, BarChart3, Layers, Zap, Pencil, Terminal,
} from 'lucide-react'

const quickStart = [
  {
    step: '01',
    title: 'Install',
    code: 'npm install -g openmemory-mcp',
    desc: 'Install globally via npm or run directly with npx.',
  },
  {
    step: '02',
    title: 'Run',
    code: 'openmemory start --network',
    desc: 'Start MCP + HTTP server. Add --network for LAN access.',
  },
  {
    step: '03',
    title: 'Connect',
    code: '// Add to claude_desktop_config.json\n{\n  "mcpServers": {\n    "sharedmind": {\n      "command": "openmemory"\n    }\n  }\n}',
    desc: 'Add to any MCP-compatible client config.',
  },
]

const mcpTools = [
  { icon: Download, name: 'save_memory', desc: 'Save with auto-dedup & embeddings' },
  { icon: Pencil, name: 'update_memory', desc: 'Update content, tags, metadata' },
  { icon: Trash2, name: 'delete_memory', desc: 'Soft delete with 30-day recovery' },
  { icon: List, name: 'list_memories', desc: 'Paginated listing with filters' },
  { icon: Search, name: 'search_memory', desc: 'Full-text search (FTS5)' },
  { icon: Brain, name: 'search_semantic', desc: 'AI-powered similarity search' },
  { icon: Calendar, name: 'search_by_date', desc: 'Filter by date range' },
  { icon: Zap, name: 'smart_retrieve', desc: 'Context retrieval within token budget' },
  { icon: BarChart3, name: 'memory_stats', desc: 'Stats by source, category, size' },
  { icon: Upload, name: 'export_memories', desc: 'Export to JSON, CSV, Markdown' },
  { icon: Download, name: 'import_memories', desc: 'Bulk import from JSON' },
  { icon: Pin, name: 'pin_memory', desc: 'Pin & set importance scores' },
  { icon: Layers, name: 'batch_operations', desc: 'Bulk delete, update, tag' },
]

const cliCommands = [
  { cmd: 'openmemory start', desc: 'Start MCP + HTTP server' },
  { cmd: 'openmemory list', desc: 'List recent memories' },
  { cmd: 'openmemory search "query"', desc: 'Full-text search' },
  { cmd: 'openmemory save "content"', desc: 'Quick save from terminal' },
  { cmd: 'openmemory stats', desc: 'Show memory statistics' },
  { cmd: 'openmemory export --format json', desc: 'Export memories' },
  { cmd: 'openmemory import file.json', desc: 'Import from JSON' },
  { cmd: 'openmemory prune', desc: 'Delete expired memories' },
  { cmd: 'openmemory reset --confirm', desc: 'Purge all data' },
]

export default function Docs() {
  return (
    <section id="docs" className="relative py-28 px-6 bg-dark-2/50">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-3/10 border border-accent-3/20 text-accent-2 text-xs font-medium mb-4"
          >
            <BookOpen className="w-3 h-3" />
            DOCUMENTATION
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4"
          >
            Up and running in{' '}
            <span className="gradient-text">30 seconds.</span>
          </motion.h2>
        </div>

        {/* Quick Start Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          {quickStart.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="gradient-border rounded-2xl p-6"
            >
              <div className="text-3xl font-black text-accent-3/30 mb-3">{step.step}</div>
              <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
              <p className="text-sm text-zinc-400 mb-4">{step.desc}</p>
              <div className="code-block rounded-lg p-4 overflow-x-auto">
                <pre className="text-xs font-mono text-zinc-300 whitespace-pre">{step.code}</pre>
              </div>
            </motion.div>
          ))}
        </div>

        {/* 13 MCP Tools Reference */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h3 className="text-2xl font-bold text-white mb-2 text-center">13 MCP Tools</h3>
          <p className="text-zinc-400 text-center mb-8">
            Every tool available to any connected AI agent via Model Context Protocol.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {mcpTools.map((tool, i) => (
              <motion.div
                key={tool.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.03 }}
                className="gradient-border rounded-xl px-4 py-3.5 flex items-start gap-3 card-hover"
              >
                <tool.icon className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-semibold text-white">{tool.name}</div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{tool.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* CLI Commands */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16"
        >
          <h3 className="text-2xl font-bold text-white mb-2 text-center">
            <Terminal className="w-5 h-5 inline-block mr-2 text-accent" />
            CLI Commands
          </h3>
          <p className="text-zinc-400 text-center mb-8">
            Manage memories from your terminal. Full feature parity with the MCP tools.
          </p>

          <div className="max-w-2xl mx-auto code-block rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-white/[0.03] border-b border-white/5">
              <div className="w-2.5 h-2.5 rounded-full bg-rose/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-mint/60" />
              <span className="ml-2 text-[10px] text-zinc-500">Terminal</span>
            </div>
            <div className="p-5 space-y-2">
              {cliCommands.map((c) => (
                <div key={c.cmd} className="flex items-start gap-3 font-mono text-xs">
                  <span className="text-mint shrink-0">$</span>
                  <span className="text-zinc-300">{c.cmd}</span>
                  <span className="text-zinc-600 ml-auto hidden sm:block"># {c.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Environment Config */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16"
        >
          <h3 className="text-2xl font-bold text-white mb-6 text-center">Configuration</h3>
          <div className="max-w-2xl mx-auto code-block rounded-xl p-6">
            <pre className="text-xs font-mono text-zinc-300 leading-relaxed whitespace-pre">{`# Database location (default: ~/.openmemory/openmemory.db)
export OPENMEMORY_DB_PATH="~/Dropbox/openmemory/openmemory.db"

# HTTP API settings
export OPENMEMORY_HTTP_ENABLED=true
export OPENMEMORY_HTTP_PORT=3838
export OPENMEMORY_NETWORK=true         # Bind to 0.0.0.0 for LAN

# Security
export OPENMEMORY_API_TOKEN="your-token"
export OPENMEMORY_ENTERPRISE_MODE=true  # Enable auth & teams

# Performance
export OPENMEMORY_RATE_LIMIT=300        # Requests per minute
export OPENMEMORY_BACKUP_INTERVAL=86400 # Auto-backup (seconds)
export OPENMEMORY_TTL_CLEANUP_INTERVAL=60`}</pre>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
