import { motion } from 'framer-motion'
import { User, Users, Building2, Wifi, Globe, Server } from 'lucide-react'

const useCases = [
  {
    icon: User,
    title: 'Single User',
    subtitle: 'Personal Memory',
    desc: 'Run SharedMind on your machine. All your AI tools share one memory — with semantic search, auto-dedup, and smart retrieval built in.',
    features: [
      'Install with a single npx command',
      '13 MCP tools + 9 CLI commands',
      'Semantic search with local AI embeddings',
      'Auto-deduplication of similar memories',
      'TTL expiration & pinned memories',
      'Cross-device sync via cloud folders',
    ],
    color: 'accent',
    iconColor: 'text-accent',
    bgColor: 'bg-accent-3/10',
    borderColor: 'border-accent-3/30',
  },
  {
    icon: Wifi,
    title: 'Local Network Team',
    subtitle: 'Team Memory',
    desc: 'Share memory across your local network. 40+ HTTP API endpoints, web dashboard, and analytics — no internet required.',
    features: [
      'HTTP API with 40+ endpoints',
      'Web dashboard (memories, search, stats, graph)',
      'Team-wide knowledge sharing',
      'Analytics: trends, queries, agent activity',
      'Backup & restore with auto-backup',
      'Export to JSON, CSV, Markdown',
    ],
    color: 'mint',
    iconColor: 'text-mint',
    bgColor: 'bg-mint/10',
    borderColor: 'border-mint/30',
    popular: true,
  },
  {
    icon: Building2,
    title: 'Multi-User Enterprise',
    subtitle: 'Organization Memory',
    desc: 'Full enterprise deployment with auth, teams, billing, webhooks, rate limiting, and admin controls.',
    features: [
      'User auth (registration, login, API keys)',
      'Team management (owner/admin/member)',
      'Webhooks with HMAC-SHA256 signing',
      'Rate limiting per user/plan tier',
      'Audit logs & access logging',
      'Stripe billing integration',
    ],
    color: 'amber',
    iconColor: 'text-amber',
    bgColor: 'bg-amber/10',
    borderColor: 'border-amber/30',
  },
]

export default function UseCases() {
  return (
    <section id="use-cases" className="relative py-28 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-3/10 border border-accent-3/20 text-accent-2 text-xs font-medium mb-4"
          >
            USE CASES
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4"
          >
            Built for{' '}
            <span className="gradient-text">every scale.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-zinc-400 text-lg max-w-xl mx-auto"
          >
            From solo developers to enterprise teams — SharedMind adapts to your needs.
          </motion.p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {useCases.map((uc, i) => (
            <motion.div
              key={uc.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative gradient-border rounded-2xl p-7 card-hover ${
                uc.popular ? 'ring-1 ring-mint/20' : ''
              }`}
            >
              {uc.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-mint/10 border border-mint/30 text-mint text-xs font-medium">
                  Most Popular
                </div>
              )}

              <div className={`w-12 h-12 rounded-xl ${uc.bgColor} flex items-center justify-center mb-5`}>
                <uc.icon className={`w-6 h-6 ${uc.iconColor}`} />
              </div>

              <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-1">
                {uc.subtitle}
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{uc.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-6">{uc.desc}</p>

              <ul className="space-y-2.5">
                {uc.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-zinc-300">
                    <div className={`w-1.5 h-1.5 rounded-full ${uc.bgColor} mt-1.5 shrink-0`} />
                    {feat}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
