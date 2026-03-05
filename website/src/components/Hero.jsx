import { motion } from 'framer-motion'
import { ArrowRight, Zap, Shield, Globe } from 'lucide-react'

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-grid">
      {/* Ambient glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-3/10 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-mint/5 rounded-full blur-[128px] pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-24 pb-20 text-center">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent-3/10 border border-accent-3/20 text-accent-2 text-sm font-medium mb-8"
        >
          <Zap className="w-3.5 h-3.5" />
          Open Source Memory Layer for AI
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1] mb-6"
        >
          One Memory.{' '}
          <span className="gradient-text">Every AI.</span>
          <br />
          <span className="text-zinc-400 text-4xl sm:text-5xl lg:text-6xl font-bold">
            Fully Yours.
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          SharedMind is a self-hosted, open-source universal memory server.
          Share context across Claude, ChatGPT, Gemini, Copilot, and any MCP-compatible AI tool.
          Your data never leaves your machine.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
        >
          <a
            href="#docs"
            className="group flex items-center gap-2 px-7 py-3.5 rounded-xl bg-accent-3 hover:bg-accent-3/90 text-white font-semibold text-base transition-all shadow-lg shadow-accent-3/20"
          >
            Get Started Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-7 py-3.5 rounded-xl border border-white/10 hover:border-white/20 text-zinc-300 hover:text-white font-medium text-base transition-all"
          >
            View on GitHub
          </a>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-8 sm:gap-12"
        >
          {[
            { icon: Zap, label: '13 MCP Tools', desc: 'Complete memory suite' },
            { icon: Shield, label: 'Self-Hosted', desc: 'Your data, your server' },
            { icon: Globe, label: '40+ API Endpoints', desc: 'REST + Dashboard' },
          ].map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent-3/10 flex items-center justify-center">
                <stat.icon className="w-5 h-5 text-accent" />
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold text-white">{stat.label}</div>
                <div className="text-xs text-zinc-500">{stat.desc}</div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Terminal Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 max-w-2xl mx-auto"
        >
          <div className="code-block rounded-xl overflow-hidden shadow-2xl shadow-black/40">
            <div className="flex items-center gap-2 px-4 py-3 bg-white/[0.03] border-b border-white/5">
              <div className="w-3 h-3 rounded-full bg-rose/60" />
              <div className="w-3 h-3 rounded-full bg-amber/60" />
              <div className="w-3 h-3 rounded-full bg-mint/60" />
              <span className="ml-2 text-xs text-zinc-500">Terminal</span>
            </div>
            <div className="p-6 font-mono text-sm leading-relaxed text-left">
              <div className="text-zinc-500">{'# Install SharedMind globally'}</div>
              <div className="mt-1">
                <span className="text-mint">$</span>{' '}
                <span className="text-zinc-300">npx openmemory-mcp</span>
              </div>
              <div className="mt-3 text-zinc-500">{'# Add to your MCP client config'}</div>
              <div className="mt-1 text-accent-2">{'{'}</div>
              <div className="ml-4 text-zinc-300">
                <span className="text-accent">"mcpServers"</span>: {'{'}
              </div>
              <div className="ml-8 text-zinc-300">
                <span className="text-amber">"sharedmind"</span>: {'{'}
              </div>
              <div className="ml-12 text-zinc-300">
                <span className="text-mint">"command"</span>:{' '}
                <span className="text-amber">"openmemory"</span>
              </div>
              <div className="ml-8 text-zinc-300">{'}'}</div>
              <div className="ml-4 text-zinc-300">{'}'}</div>
              <div className="text-accent-2">{'}'}</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
