import { motion } from 'framer-motion'
import { Check, ArrowRight, Sparkles, Cloud } from 'lucide-react'

const plans = [
  {
    name: 'Single User',
    price: 'Free',
    period: 'open source',
    desc: 'For individual developers. Run on your own machine.',
    features: [
      'Unlimited memories',
      'All 13 MCP tools',
      'Semantic search & auto-dedup',
      'Smart retrieve with token budgets',
      '9 CLI commands',
      'MIT open-source license',
    ],
    cta: 'Get Started',
    ctaLink: '#docs',
    highlighted: false,
    color: 'accent',
  },
  {
    name: 'Network Team',
    price: 'Free',
    period: 'open source',
    desc: 'For teams on a local network. Shared AI memory, no cloud needed.',
    features: [
      'Everything in Single User',
      '40+ HTTP API endpoints',
      'Web dashboard & analytics',
      'Multi-user with team sharing',
      'Backup, restore & export',
      'Docker deployment',
    ],
    cta: 'Get Started',
    ctaLink: '#docs',
    highlighted: false,
    color: 'accent',
  },
  {
    name: 'Self-Hosted',
    price: 'Free',
    period: 'open source',
    desc: 'Deploy on your own server or cloud infrastructure. Full control.',
    features: [
      'Everything in Network Team',
      'Auth, API keys & role management',
      'Webhooks (HMAC-SHA256)',
      'Rate limiting per user/plan',
      'Stripe billing integration',
      'Audit logs & access logging',
    ],
    cta: 'Get Started',
    ctaLink: '#docs',
    highlighted: false,
    color: 'accent',
  },
  {
    name: 'Cloud Hosted',
    price: '$9',
    period: '/user/month',
    desc: 'We host & manage it for you. Zero setup, always online.',
    features: [
      'Everything in Self-Hosted',
      'Managed cloud infrastructure',
      'Automatic backups & updates',
      '99.9% uptime SLA',
      'Priority support',
      'No server maintenance',
    ],
    cta: 'Start Free Trial',
    ctaLink: '#docs',
    highlighted: true,
    color: 'mint',
  },
]

export default function Pricing() {
  return (
    <section id="pricing" className="relative py-28 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-3/10 border border-accent-3/20 text-accent-2 text-xs font-medium mb-4"
          >
            PRICING
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4"
          >
            Simple,{' '}
            <span className="gradient-text">transparent pricing.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-zinc-400 text-lg max-w-xl mx-auto"
          >
            Self-host for free, forever. Or let us host it for you.
          </motion.p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative gradient-border rounded-2xl p-8 card-hover ${
                plan.highlighted ? 'ring-1 ring-mint/20' : ''
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-mint/10 border border-mint/30 text-mint text-xs font-medium flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Best Value
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
                <p className="text-sm text-zinc-500 mb-4">{plan.desc}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                  {plan.period && (
                    <span className="text-sm text-zinc-500">{plan.period}</span>
                  )}
                </div>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-zinc-300">
                    <Check className="w-4 h-4 text-mint shrink-0 mt-0.5" />
                    {feat}
                  </li>
                ))}
              </ul>

              <a
                href={plan.ctaLink}
                className={`group flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold text-sm transition-all ${
                  plan.highlighted
                    ? 'bg-mint text-dark hover:bg-mint/90'
                    : 'bg-white/5 text-white hover:bg-white/10 border border-white/10'
                }`}
              >
                {plan.cta}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </motion.div>
          ))}
        </div>

        {/* Bottom Note */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="text-center text-sm text-zinc-500 mt-10"
        >
          Open source = always free. Only pay if you want us to host it for you.
        </motion.p>
      </div>
    </section>
  )
}
