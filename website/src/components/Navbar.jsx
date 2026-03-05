import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, Brain, Github } from 'lucide-react'

const navLinks = [
  { name: 'Features', href: '#features' },
  { name: 'Architecture', href: '#architecture' },
  { name: 'Use Cases', href: '#use-cases' },
  { name: 'Docs', href: '#docs' },
  { name: 'Pricing', href: '#pricing' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-dark/80 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="flex items-center gap-2.5 group">
          <div className="relative">
            <Brain className="w-7 h-7 text-accent" />
            <div className="absolute inset-0 bg-accent/20 rounded-full blur-lg group-hover:bg-accent/30 transition-colors" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            Shared<span className="gradient-text">Mind</span>
          </span>
        </a>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="text-sm text-zinc-400 hover:text-white transition-colors duration-200"
            >
              {link.name}
            </a>
          ))}
        </div>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-3">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors px-3 py-2"
          >
            <Github className="w-4 h-4" />
            GitHub
          </a>
          <a
            href="#docs"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-accent-3 hover:bg-accent-3/90 text-white transition-colors"
          >
            Get Started
          </a>
        </div>

        {/* Mobile Toggle */}
        <button
          className="md:hidden text-zinc-400 hover:text-white"
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-dark-2 border-b border-white/5"
          >
            <div className="px-6 py-4 flex flex-col gap-3">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="text-sm text-zinc-400 hover:text-white py-2 transition-colors"
                  onClick={() => setOpen(false)}
                >
                  {link.name}
                </a>
              ))}
              <div className="border-t border-white/5 pt-3 mt-1 flex flex-col gap-2">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white py-2"
                >
                  <Github className="w-4 h-4" />
                  GitHub
                </a>
                <a
                  href="#docs"
                  className="text-sm font-medium px-4 py-2.5 rounded-lg bg-accent-3 text-white text-center"
                >
                  Get Started
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
