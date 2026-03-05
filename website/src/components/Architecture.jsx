import { motion } from 'framer-motion'
import { Brain, MessageSquare, Sparkles, Bot, Code, Database } from 'lucide-react'

const aiTools = [
  { name: 'Claude', icon: Brain, color: 'text-accent' },
  { name: 'ChatGPT', icon: MessageSquare, color: 'text-mint' },
  { name: 'Gemini', icon: Sparkles, color: 'text-amber' },
  { name: 'Copilot', icon: Code, color: 'text-rose' },
  { name: 'Any MCP Client', icon: Bot, color: 'text-accent-2' },
]

export default function Architecture() {
  return (
    <section id="architecture" className="relative py-28 px-6 bg-dark-2/50">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-3/10 border border-accent-3/20 text-accent-2 text-xs font-medium mb-4"
          >
            HOW IT WORKS
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4"
          >
            One Memory Graph.{' '}
            <span className="gradient-text">Every AI Tool.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-zinc-400 text-lg max-w-2xl mx-auto"
          >
            SharedMind uses the MCP protocol to create a universal memory layer.
            Tell one AI something — every connected AI knows it.
          </motion.p>
        </div>

        {/* Architecture Diagram */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative"
        >
          {/* AI Tools Row */}
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            {aiTools.map((tool, i) => (
              <motion.div
                key={tool.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="gradient-border rounded-xl px-5 py-4 flex items-center gap-3 card-hover"
              >
                <tool.icon className={`w-5 h-5 ${tool.color}`} />
                <span className="text-sm font-medium text-zinc-300">{tool.name}</span>
                <span className="text-[10px] text-zinc-600 font-mono">MCP Client</span>
              </motion.div>
            ))}
          </div>

          {/* Connection Lines */}
          <div className="flex justify-center my-4">
            <div className="flex flex-col items-center gap-1">
              <div className="w-px h-8 bg-gradient-to-b from-accent/40 to-accent/10" />
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
                <span>MCP Protocol</span>
              </div>
              <div className="w-px h-8 bg-gradient-to-b from-accent/10 to-accent/40" />
            </div>
          </div>

          {/* SharedMind Server */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="relative mx-auto max-w-md"
          >
            <div className="gradient-border rounded-2xl p-8 text-center glow-accent">
              <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-3/15 mb-4">
                <Brain className="w-8 h-8 text-accent" />
                <div className="absolute inset-0 rounded-2xl bg-accent/20 animate-pulse-ring" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">SharedMind MCP Server</h3>
              <p className="text-sm text-zinc-400 mb-4">Node.js + MCP SDK + Local Embeddings</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {[
                  'save_memory', 'update_memory', 'delete_memory', 'list_memories',
                  'search_memory', 'search_semantic', 'search_by_date', 'smart_retrieve',
                  'memory_stats', 'export_memories', 'import_memories', 'pin_memory',
                  'batch_operations',
                ].map((tool) => (
                  <span
                    key={tool}
                    className="px-2 py-0.5 rounded-md bg-dark/60 border border-white/5 text-[10px] font-mono text-zinc-400"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Connection to DB */}
          <div className="flex justify-center my-4">
            <div className="flex flex-col items-center gap-1">
              <div className="w-px h-8 bg-gradient-to-b from-mint/40 to-mint/10" />
              <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
                <span>Local Storage</span>
              </div>
              <div className="w-px h-8 bg-gradient-to-b from-mint/10 to-mint/40" />
            </div>
          </div>

          {/* Database */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="mx-auto max-w-sm"
          >
            <div className="gradient-border rounded-2xl p-6 text-center">
              <Database className="w-8 h-8 text-mint mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-1">SQLite + FTS5 + Embeddings</h3>
              <p className="text-sm text-zinc-400">
                Local database with full-text search, semantic embeddings, deduplication, and auto-backups.
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
