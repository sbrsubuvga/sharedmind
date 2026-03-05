import { motion } from 'framer-motion'
import {
  Shield,
  Globe,
  Code2,
  Database,
  Search,
  Users,
  Lock,
  Cpu,
  Network,
  Brain,
  Terminal,
  Copy,
  Clock,
  BarChart3,
  Webhook,
  Layers,
  HardDrive,
  Gauge,
} from 'lucide-react'

const features = [
  {
    icon: Code2,
    title: 'Open Source',
    desc: 'Fully open-source under MIT License. Audit, fork, contribute — the code is yours.',
    color: 'text-accent',
    bg: 'bg-accent-3/10',
  },
  {
    icon: Shield,
    title: 'Self-Hosted',
    desc: 'Runs on your machine or your server. No cloud dependency. Complete data sovereignty.',
    color: 'text-mint',
    bg: 'bg-mint/10',
  },
  {
    icon: Globe,
    title: '13 MCP Tools',
    desc: 'Save, search, semantic search, smart retrieve, batch ops, import/export, pin, stats, and more.',
    color: 'text-amber',
    bg: 'bg-amber/10',
  },
  {
    icon: Brain,
    title: 'Semantic Search',
    desc: 'Local AI embeddings (MiniLM-L6-v2) for semantic similarity search. No API calls needed.',
    color: 'text-accent-2',
    bg: 'bg-accent/10',
  },
  {
    icon: Copy,
    title: 'Auto Deduplication',
    desc: 'Detects duplicate & related memories using semantic similarity. Configurable thresholds.',
    color: 'text-rose',
    bg: 'bg-rose/10',
  },
  {
    icon: Database,
    title: 'SQLite + FTS5',
    desc: 'Lightning-fast local storage with full-text search. Zero-config, single file database.',
    color: 'text-mint',
    bg: 'bg-mint/10',
  },
  {
    icon: Users,
    title: 'Multi-User & Teams',
    desc: 'User registration, login, API keys, team management with owner/admin/member roles.',
    color: 'text-amber',
    bg: 'bg-amber/10',
  },
  {
    icon: Terminal,
    title: '9 CLI Commands',
    desc: 'Full CLI: start, list, search, save, stats, export, import, prune, and reset.',
    color: 'text-accent',
    bg: 'bg-accent-3/10',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    desc: 'Usage trends, popular queries, agent activity, memory lifecycle metrics, and relationship graph.',
    color: 'text-rose',
    bg: 'bg-rose/10',
  },
  {
    icon: Network,
    title: '40+ HTTP API Endpoints',
    desc: 'Full REST API with OpenAPI docs. Memory CRUD, search, batch ops, analytics, backups.',
    color: 'text-mint',
    bg: 'bg-mint/10',
  },
  {
    icon: Layers,
    title: 'Web Dashboard',
    desc: 'Built-in UI for browsing memories, searching, viewing stats, logs, graph, and managing backups.',
    color: 'text-amber',
    bg: 'bg-amber/10',
  },
  {
    icon: Clock,
    title: 'TTL & Auto-Cleanup',
    desc: 'Set memory expiration (1h to 30d or never). Auto-cleanup with pinned memory exemption.',
    color: 'text-accent-2',
    bg: 'bg-accent/10',
  },
  {
    icon: HardDrive,
    title: 'Backup & Recovery',
    desc: 'Automatic daily backups. Manual backup/restore. 30-day soft-delete recovery window.',
    color: 'text-accent',
    bg: 'bg-accent-3/10',
  },
  {
    icon: Webhook,
    title: 'Webhooks & Events',
    desc: 'Event-driven webhooks with HMAC-SHA256 signatures for create, update, and delete events.',
    color: 'text-rose',
    bg: 'bg-rose/10',
  },
  {
    icon: Gauge,
    title: 'Rate Limiting',
    desc: 'Token bucket rate limiter per user. Plan-based limits from 60 to unlimited req/min.',
    color: 'text-mint',
    bg: 'bg-mint/10',
  },
  {
    icon: Lock,
    title: 'Enterprise Security',
    desc: 'PBKDF2-SHA512 password hashing, API key rotation, access logs, and admin controls.',
    color: 'text-amber',
    bg: 'bg-amber/10',
  },
  {
    icon: Cpu,
    title: 'Smart Retrieve',
    desc: 'Context-optimized retrieval within token budgets. Ranks by relevance, recency, and importance.',
    color: 'text-accent-2',
    bg: 'bg-accent/10',
  },
  {
    icon: Network,
    title: 'Cross-Device Sync',
    desc: 'Sync memories via Dropbox, iCloud, Google Drive, or any file-syncing service.',
    color: 'text-rose',
    bg: 'bg-rose/10',
  },
]

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
}

export default function Features() {
  return (
    <section id="features" className="relative py-28 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-3/10 border border-accent-3/20 text-accent-2 text-xs font-medium mb-4"
          >
            FEATURES
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4"
          >
            Production-ready.{' '}
            <span className="gradient-text">Battle-tested.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-zinc-400 text-lg max-w-2xl mx-auto"
          >
            13 MCP tools, 40+ API endpoints, semantic search, auto-dedup, web dashboard,
            CLI, analytics, enterprise auth — all in a single Node.js process.
          </motion.p>
        </div>

        {/* Feature Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-50px' }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {features.map((f) => (
            <motion.div
              key={f.title}
              variants={itemVariants}
              className="gradient-border rounded-2xl p-6 card-hover"
            >
              <div className={`w-11 h-11 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                <f.icon className={`w-5 h-5 ${f.color}`} />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
