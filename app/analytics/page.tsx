'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { LayoutGrid, Video, Image, RefreshCw } from 'lucide-react'
import { Post, PostType } from '@/types'

const TYPE_ICONS: Record<PostType, React.ReactNode> = {
  carousel: <LayoutGrid size={14} />,
  reel: <Video size={14} />,
  single: <Image size={14} />,
}

interface Stats {
  totalPosts: number
  totalReach: number
  totalSaves: number
  avgSaves: number
  topPosts: Post[]
  typeBreakdown: { type: PostType; count: number; avgSaves: number }[]
}

function mapDbPost(raw: Record<string, unknown>): Post {
  return {
    id: raw.id as string,
    topic: raw.topic as string,
    caption: raw.caption as string,
    hashtags: (raw.hashtags as string[]) ?? [],
    carouselSlides: (raw.carousel_slides as Post['carouselSlides']) ?? [],
    reelScript: (raw.reel_script as string) ?? '',
    postType: raw.post_type as PostType,
    status: raw.status as Post['status'],
    scheduledAt: raw.scheduled_at ? new Date(raw.scheduled_at as string) : null,
    postedAt: raw.posted_at ? new Date(raw.posted_at as string) : null,
    instagramPostId: (raw.instagram_post_id as string) ?? null,
    reach: (raw.reach as number) ?? 0,
    saves: (raw.saves as number) ?? 0,
    followsGained: (raw.follows_gained as number) ?? 0,
    createdAt: new Date(raw.created_at as string),
  }
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-anta-surface border border-anta-border rounded p-5">
      <p className="font-mono text-xs text-anta-muted uppercase tracking-wider mb-2">{label}</p>
      <p className="font-syne text-2xl font-bold text-anta-text">{value}</p>
    </div>
  )
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`bg-anta-highlight animate-pulse rounded ${className}`} />
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [insight, setInsight] = useState<string>('')
  const [insightLoading, setInsightLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null)

  function showToast(msg: string, error = false) {
    setToast({ msg, error })
    setTimeout(() => setToast(null), 4000)
  }

  function computeStats(data: Post[]) {
    const totalPosts = data.length
    const totalReach = data.reduce((s, p) => s + p.reach, 0)
    const totalSaves = data.reduce((s, p) => s + p.saves, 0)
    const avgSaves = totalPosts > 0 ? Math.round(totalSaves / totalPosts) : 0

    const topPosts = [...data]
      .filter((p) => p.saves > 0)
      .sort((a, b) => b.saves - a.saves)
      .slice(0, 5)

    const types: PostType[] = ['carousel', 'reel', 'single']
    const typeBreakdown = types.map((type) => {
      const typePosts = data.filter((p) => p.postType === type)
      const avg =
        typePosts.length > 0
          ? Math.round(typePosts.reduce((s, p) => s + p.saves, 0) / typePosts.length)
          : 0
      return { type, count: typePosts.length, avgSaves: avg }
    })

    setStats({ totalPosts, totalReach, totalSaves, avgSaves, topPosts, typeBreakdown })
  }

  const fetchInsight = useCallback(async (data: Post[]) => {
    if (data.length === 0) {
      setInsight('No posts yet. Start generating content to see AI insights here.')
      return
    }
    setInsightLoading(true)
    try {
      const summary = data
        .slice(0, 10)
        .map((p) => `"${p.topic}" (${p.postType}) — saves: ${p.saves}, reach: ${p.reach}`)
        .join('\n')

      const res = await fetch('/api/analytics-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary }),
      })
      if (!res.ok) throw new Error('Insight API error')
      const json = await res.json()
      setInsight(json.insight ?? '')
    } catch {
      showToast('Could not load AI insight. Try refreshing.', true)
    } finally {
      setInsightLoading(false)
    }
  }, [])

  async function loadPosts(): Promise<Post[]> {
    const res = await fetch('/api/posts')
    if (!res.ok) throw new Error('Failed to load posts')
    const raw: Record<string, unknown>[] = await res.json()
    const mapped = raw.map(mapDbPost)
    computeStats(mapped)
    return mapped
  }

  useEffect(() => {
    loadPosts()
      .then((mapped) => fetchInsight(mapped))
      .catch(() => showToast('Failed to load analytics data.', true))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSync() {
    setSyncing(true)
    try {
      await fetch('/api/sync-analytics', { method: 'POST' })
      setLastSynced(new Date())
      const mapped = await loadPosts()
      await fetchInsight(mapped)
      showToast('Analytics synced.')
    } catch {
      showToast('Sync failed. Try again.', true)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 border font-mono text-sm px-4 py-3 rounded ${
            toast.error
              ? 'bg-anta-surface border-red-400/40 text-red-400'
              : 'bg-anta-surface border-anta-accent text-anta-accent'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="font-syne text-xl font-bold text-anta-text">Analytics</h1>
        <div className="flex items-center gap-3">
          {lastSynced && (
            <span className="font-mono text-xs text-anta-muted">
              Synced {format(lastSynced, 'h:mm a')}
            </span>
          )}
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 px-3 py-2 font-mono text-xs border border-anta-border text-anta-muted rounded hover:border-anta-accent hover:text-anta-text transition-colors disabled:opacity-40"
          >
            <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
            Sync Analytics
          </button>
        </div>
      </div>

      {/* Stat cards */}
      {!stats ? (
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => <SkeletonBlock key={i} className="h-24" />)}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Posts" value={stats.totalPosts} />
          <StatCard label="Total Reach" value={stats.totalReach.toLocaleString()} />
          <StatCard label="Total Saves" value={stats.totalSaves.toLocaleString()} />
          <StatCard label="Avg Saves/Post" value={stats.avgSaves} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Top posts */}
        <div className="bg-anta-surface border border-anta-border rounded p-5">
          <p className="font-mono text-xs text-anta-muted uppercase tracking-wider mb-4">
            Top Posts by Saves
          </p>
          {!stats ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <SkeletonBlock key={i} className="h-6" />)}
            </div>
          ) : stats.topPosts.length === 0 ? (
            <p className="text-anta-muted font-mono text-xs">No posted content yet</p>
          ) : (
            <div className="space-y-3">
              {stats.topPosts.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="font-mono text-xs text-anta-muted w-5">{i + 1}</span>
                  <span className="text-anta-muted">{TYPE_ICONS[p.postType]}</span>
                  <span className="flex-1 text-anta-text text-xs truncate">{p.topic}</span>
                  <span className="font-mono text-xs text-anta-accent">{p.saves} saves</span>
                  <span className="font-mono text-xs text-anta-muted">{p.reach} reach</span>
                  {p.postedAt && (
                    <span className="font-mono text-xs text-anta-muted">
                      {format(new Date(p.postedAt), 'MMM d')}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Type breakdown */}
        <div className="bg-anta-surface border border-anta-border rounded p-5">
          <p className="font-mono text-xs text-anta-muted uppercase tracking-wider mb-4">
            Post Type Breakdown
          </p>
          {!stats ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => <SkeletonBlock key={i} className="h-6" />)}
            </div>
          ) : (
            <div className="space-y-4">
              {stats.typeBreakdown.map(({ type, count, avgSaves }) => (
                <div key={type} className="flex items-center gap-3">
                  <span className="text-anta-muted">{TYPE_ICONS[type]}</span>
                  <span className="font-mono text-xs text-anta-text capitalize w-20">{type}</span>
                  <span className="font-mono text-xs text-anta-muted">{count} posts</span>
                  <div className="flex-1 h-1 bg-anta-border rounded overflow-hidden">
                    <div
                      className="h-full bg-anta-accent rounded"
                      style={{ width: `${Math.min(100, avgSaves * 5)}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-anta-muted">{avgSaves} avg saves</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Insight */}
      <div className="bg-anta-surface border border-anta-accent/20 rounded p-5">
        <p className="font-mono text-xs text-anta-accent uppercase tracking-wider mb-3">
          AI Insight
        </p>
        {insightLoading ? (
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-4/5" />
          </div>
        ) : (
          <p className="text-anta-text text-sm leading-relaxed">
            {insight || 'No insight yet.'}
          </p>
        )}
      </div>
    </div>
  )
}
