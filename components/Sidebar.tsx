'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Sparkles, CalendarDays, TrendingUp, BarChart2, Settings } from 'lucide-react'

const navLinks = [
  { href: '/', label: 'Generate', icon: Sparkles },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/trends', label: 'Trends', icon: TrendingUp },
  { href: '/analytics', label: 'Analytics', icon: BarChart2 },
]

interface HealthStatus {
  scraperOnline: boolean
  instagramConnected: boolean
}

export default function Sidebar() {
  const pathname = usePathname()
  const [health, setHealth] = useState<HealthStatus>({
    scraperOnline: false,
    instagramConnected: false,
  })

  async function checkHealth() {
    try {
      const res = await fetch('/api/health-check')
      if (res.ok) {
        const data = await res.json()
        setHealth(data)
      }
    } catch {
      // service not ready yet
    }
  }

  useEffect(() => {
    checkHealth()
    const interval = setInterval(checkHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <aside className="fixed left-0 top-0 h-screen w-[220px] bg-anta-surface border-r border-anta-border flex flex-col z-50">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-anta-border">
        <span className="font-mono text-anta-accent text-sm tracking-widest font-bold">
          ⚙ ANTA
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4">
        {navLinks.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-5 py-3 text-sm transition-colors ${
                isActive
                  ? 'text-anta-accent border-l-2 border-anta-accent bg-anta-highlight'
                  : 'text-anta-muted hover:text-anta-text border-l-2 border-transparent'
              }`}
            >
              <Icon size={16} />
              <span className="font-mono">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Status indicators */}
      <div className="px-5 py-5 border-t border-anta-border space-y-2">
        <StatusDot label="Instagram" online={health.instagramConnected} />
        <StatusDot label="Scraper" online={health.scraperOnline} />
      </div>
    </aside>
  )
}

function StatusDot({ label, online }: { label: string; online: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`w-2 h-2 rounded-full ${online ? 'bg-anta-accent' : 'bg-anta-muted'}`}
      />
      <span className="font-mono text-xs text-anta-muted">{label}</span>
    </div>
  )
}
