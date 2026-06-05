'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react'
import { Trend, ContentSuggestion, PostType } from '@/types'
import { format } from 'date-fns'

const TYPE_COLORS: Record<PostType, string> = {
  carousel: 'text-anta-accent border-anta-accent/30 bg-anta-accent/10',
  reel: 'text-anta-blue border-anta-blue/30 bg-anta-blue/10',
  single: 'text-anta-muted border-anta-border bg-anta-highlight',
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

export default function TrendsPage() {
  const router = useRouter()
  const [suggestions, setSuggestions] = useState<ContentSuggestion[]>([])
  const [trends, setTrends] = useState<Trend[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastFetched, setLastFetched] = useState<Date | null>(null)
  const [rawOpen, setRawOpen] = useState(false)

  async function loadTrends(force = false) {
    setLoading(true)
    setError(null)

    const url = force ? '/api/trends?refresh=true' : '/api/trends'
    try {
      const res = await fetch(url)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Failed to fetch trends')
      }
      const data = await res.json()
      setSuggestions(data.suggestions ?? [])
      setTrends(data.trends ?? [])
      setLastFetched(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTrends() }, [])

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-syne text-xl font-bold text-anta-text">Trends</h1>
        <div className="flex items-center gap-3">
          {lastFetched && (
            <span className="font-mono text-xs text-anta-muted">
              Updated {format(lastFetched, 'h:mm a')}
            </span>
          )}
          <button
            onClick={() => loadTrends(true)}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 font-mono text-xs border border-anta-border text-anta-muted rounded hover:border-anta-accent hover:text-anta-text transition-colors disabled:opacity-40"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-anta-surface border border-anta-border rounded p-6 text-center mb-6">
          <p className="text-anta-muted font-mono text-sm mb-1">Scraper service offline</p>
          <p className="text-anta-muted font-mono text-xs">{error}</p>
          <p className="text-anta-muted font-mono text-xs mt-2">
            Start it: <span className="text-anta-accent">cd scraper-service &amp;&amp; python main.py</span>
          </p>
        </div>
      )}

      {loading && !error && (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 bg-anta-highlight animate-pulse rounded" />
          ))}
        </div>
      )}

      {!loading && !error && suggestions.length > 0 && (
        <>
          <h2 className="font-mono text-xs text-anta-muted uppercase tracking-wider mb-4">
            AI Suggestions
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
                        `/?topic=${encodeURIComponent(s.angle)}&type=${s.recommendedPostType}`
                      )
                    }
                    className="ml-4 px-3 py-1.5 bg-anta-accent text-black font-mono text-xs font-bold rounded hover:bg-opacity-90 flex-shrink-0"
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
    </div>
  )
}
