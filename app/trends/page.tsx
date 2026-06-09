'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react'
import { Trend, ContentSuggestion, PostType, Platform } from '@/types'
import { format } from 'date-fns'

const TYPE_COLORS: Record<PostType, string> = {
  carousel: 'text-anta-accent border-anta-accent/30 bg-anta-accent/10',
  reel: 'text-anta-blue border-anta-blue/30 bg-anta-blue/10',
  single: 'text-anta-muted border-anta-border bg-anta-highlight',
  text_post: 'text-[#0A66C2] border-[#0A66C2]/30 bg-[#0A66C2]/10',
  article: 'text-purple-400 border-purple-400/30 bg-purple-400/10',
}

function LinkedInIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  )
}

function InstagramIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
    </svg>
  )
}

function ScoreBar({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-anta-border rounded overflow-hidden">
        <div
          className="h-full bg-anta-accent rounded"
          style={{ width: `${(score / 10) * 100}%` }}
        />
      </div>
      <span className="font-mono text-xs text-anta-muted">{score}/10</span>
    </div>
  )
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`bg-anta-highlight animate-pulse rounded ${className}`} />
}

export default function TrendsPage() {
  const router = useRouter()
  const [platform, setPlatform] = useState<Platform>('instagram')
  const [suggestions, setSuggestions] = useState<ContentSuggestion[]>([])
  const [trends, setTrends] = useState<Trend[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastFetched, setLastFetched] = useState<Date | null>(null)
  const [rawOpen, setRawOpen] = useState(false)
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null)

  function showToast(msg: string, isError = false) {
    setToast({ msg, error: isError })
    setTimeout(() => setToast(null), 4000)
  }

  async function loadTrends(force = false) {
    setLoading(true)
    setError(null)
    setSuggestions([])
    setTrends([])

    const params = new URLSearchParams({ platform })
    if (force) params.set('refresh', 'true')

    try {
      const res = await fetch(`/api/trends?${params}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Failed to fetch trends')
      }
      const data = await res.json()
      setSuggestions(data.suggestions ?? [])
      setTrends(data.trends ?? [])
      setLastFetched(new Date())
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setError(msg)
      showToast(
        msg.includes('scraper') || msg.includes('unreachable')
          ? 'Scraper service offline. Start it: cd scraper-service && python main.py'
          : `Failed to load trends: ${msg}`,
        true
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTrends() }, [platform])

  const isLinkedIn = platform === 'linkedin'

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 border font-mono text-sm px-4 py-3 rounded max-w-sm ${
            toast.error
              ? 'bg-anta-surface border-red-400/40 text-red-400'
              : 'bg-anta-surface border-anta-accent text-anta-accent'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="font-syne text-xl font-bold text-anta-text">Trends</h1>
        <div className="flex items-center gap-3">
          {lastFetched && (
            <span className="font-mono text-xs text-anta-muted">
              Updated {format(lastFetched, 'h:mm a')}
            </span>
          )}
          <button
            onClick={() => {
              loadTrends(true)
              showToast('Refreshing trends — this may take a moment...')
            }}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 font-mono text-xs border border-anta-border text-anta-muted rounded hover:border-anta-accent hover:text-anta-text transition-colors disabled:opacity-40"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Platform tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setPlatform('instagram')}
          className={`flex items-center gap-2 px-4 py-2 font-mono text-xs rounded border transition-colors ${
            platform === 'instagram'
              ? 'border-anta-accent text-anta-accent bg-anta-highlight'
              : 'border-anta-border text-anta-muted hover:border-anta-muted'
          }`}
        >
          <InstagramIcon size={12} />
          Instagram Trends
        </button>
        <button
          onClick={() => setPlatform('linkedin')}
          className={`flex items-center gap-2 px-4 py-2 font-mono text-xs rounded border transition-colors ${
            platform === 'linkedin'
              ? 'border-[#0A66C2] text-[#0A66C2] bg-[#0A66C2]/10'
              : 'border-anta-border text-anta-muted hover:border-anta-muted'
          }`}
        >
          <LinkedInIcon size={12} />
          LinkedIn Trends
        </button>
      </div>

      {/* Loading skeletons */}
      {loading && !error && (
        <div className="space-y-4">
          <p className="font-mono text-xs text-anta-muted">
            Scraping {isLinkedIn ? 'LinkedIn' : 'Instagram'} trends + running AI analysis — first load takes ~15s...
          </p>
          {[...Array(5)].map((_, i) => (
            <SkeletonBlock key={i} className="h-28" />
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="bg-anta-surface border border-anta-border rounded p-6 text-center">
          <p className="text-anta-muted font-mono text-sm mb-1">Scraper service offline</p>
          <p className="text-anta-muted font-mono text-xs mb-3">{error}</p>
          <p className="font-mono text-xs">
            Start it:{' '}
            <span className="text-anta-accent">cd scraper-service &amp;&amp; python main.py</span>
          </p>
          <button
            onClick={() => loadTrends()}
            className="mt-4 px-4 py-2 font-mono text-xs border border-anta-border text-anta-muted rounded hover:border-anta-accent hover:text-anta-text transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && suggestions.length > 0 && (
        <>
          <h2 className="font-mono text-xs text-anta-muted uppercase tracking-wider mb-4">
            AI Suggestions — {isLinkedIn ? 'LinkedIn' : 'Instagram'}
          </h2>
          <div className="grid gap-4 mb-8">
            {suggestions.map((s, i) => (
              <div
                key={s.id ?? i}
                className="bg-anta-surface border border-anta-border rounded p-5"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <p className="text-anta-text font-semibold text-sm">{s.angle}</p>
                  <span
                    className={`font-mono text-xs px-2 py-1 rounded border flex-shrink-0 ${TYPE_COLORS[s.recommendedPostType]}`}
                  >
                    {s.recommendedPostType}
                  </span>
                </div>
                <p className="text-anta-muted text-xs mb-2">{s.whyTrending}</p>
                <p className="text-anta-text text-xs italic mb-3 border-l-2 border-anta-accent pl-3">
                  &ldquo;{s.hookSentence}&rdquo;
                </p>
                <div className="flex items-center justify-between">
                  <ScoreBar score={s.relevanceScore} />
                  <button
                    onClick={() =>
                      router.push(
                        `/?topic=${encodeURIComponent(s.angle)}&type=${s.recommendedPostType}&platform=${platform}`
                      )
                    }
                    className={`ml-4 px-3 py-1.5 font-mono text-xs font-bold rounded hover:bg-opacity-90 flex-shrink-0 ${
                      isLinkedIn
                        ? 'bg-[#0A66C2] text-white'
                        : 'bg-anta-accent text-black'
                    }`}
                  >
                    Generate Post
                  </button>
                </div>
              </div>
            ))}
          </div>

          {trends.length > 0 && (
            <div>
              <button
                onClick={() => setRawOpen((v) => !v)}
                className="flex items-center gap-2 font-mono text-xs text-anta-muted hover:text-anta-text mb-4 transition-colors"
              >
                {rawOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                Raw Trends ({trends.length})
              </button>

              {rawOpen && (
                <div className="space-y-2">
                  {trends.map((t, i) => (
                    <div
                      key={t.id ?? i}
                      className="flex items-center gap-3 bg-anta-surface border border-anta-border rounded px-4 py-3"
                    >
                      <span className="font-mono text-xs bg-anta-highlight text-anta-muted border border-anta-border rounded px-2 py-0.5 flex-shrink-0">
                        {t.source}
                      </span>
                      <span className="text-anta-text text-sm flex-1 min-w-0 truncate">
                        {t.url ? (
                          <a
                            href={t.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-anta-accent flex items-center gap-1"
                          >
                            {t.title}
                            <ExternalLink size={10} className="flex-shrink-0" />
                          </a>
                        ) : (
                          t.title
                        )}
                      </span>
                      <div className="w-20 flex-shrink-0">
                        <ScoreBar score={t.relevanceScore} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {!loading && !error && suggestions.length === 0 && (
        <div className="flex items-center justify-center h-64 border border-dashed border-anta-border rounded text-anta-muted font-mono text-sm">
          No trends found. Try refreshing.
        </div>
      )}
    </div>
  )
}
