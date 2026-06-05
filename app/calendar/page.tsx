'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format, startOfWeek, addDays, addWeeks, subWeeks, isSameDay, isToday } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, X, LayoutGrid, Video, Image } from 'lucide-react'
import { Post, PostType, PostStatus } from '@/types'

const TYPE_ICONS: Record<PostType, React.ReactNode> = {
  carousel: <LayoutGrid size={14} />,
  reel: <Video size={14} />,
  single: <Image size={14} />,
}

const STATUS_COLORS: Record<PostStatus, string> = {
  draft: 'text-anta-muted bg-anta-highlight border-anta-border',
  approved: 'text-anta-blue bg-anta-highlight border-anta-border',
  scheduled: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
  posted: 'text-anta-accent bg-anta-accent/10 border-anta-accent/20',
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
    status: raw.status as PostStatus,
    scheduledAt: raw.scheduled_at ? new Date(raw.scheduled_at as string) : null,
    postedAt: raw.posted_at ? new Date(raw.posted_at as string) : null,
    instagramPostId: (raw.instagram_post_id as string) ?? null,
    reach: (raw.reach as number) ?? 0,
    saves: (raw.saves as number) ?? 0,
    followsGained: (raw.follows_gained as number) ?? 0,
    createdAt: new Date(raw.created_at as string),
  }
}

export default function CalendarPage() {
  const router = useRouter()
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [posts, setPosts] = useState<Post[]>([])
  const [selected, setSelected] = useState<Post | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  async function loadPosts() {
    const res = await fetch('/api/posts')
    const raw: Record<string, unknown>[] = await res.json()
    setPosts(raw.map(mapDbPost))
  }

  useEffect(() => { loadPosts() }, [])

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  function postsForDay(day: Date) {
    return posts.filter((p) => p.scheduledAt && isSameDay(new Date(p.scheduledAt), day))
  }

  async function handlePostNow(postId: string) {
    const res = await fetch('/api/post-to-instagram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId }),
    })
    if (res.ok) {
      showToast('Posted to Instagram!')
      setSelected(null)
      loadPosts()
    } else {
      showToast('Failed to post. Check Instagram connection.')
    }
  }

  async function handleDelete(postId: string) {
    if (!confirm('Delete this post?')) return
    await fetch(`/api/posts/${postId}`, { method: 'DELETE' })
    setSelected(null)
    loadPosts()
    showToast('Post deleted.')
  }

  return (
    <div className="relative">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-anta-surface border border-anta-accent text-anta-accent font-mono text-sm px-4 py-3 rounded">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h1 className="font-syne text-xl font-bold text-anta-text">Calendar</h1>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWeekStart(subWeeks(weekStart, 1))}
              className="p-2 text-anta-muted hover:text-anta-text border border-anta-border rounded transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-mono text-sm text-anta-muted px-3">
              {format(weekStart, 'MMM d')} – {format(addDays(weekStart, 6), 'MMM d, yyyy')}
            </span>
            <button
              onClick={() => setWeekStart(addWeeks(weekStart, 1))}
              className="p-2 text-anta-muted hover:text-anta-text border border-anta-border rounded transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-3">
        {days.map((day) => {
          const dayPosts = postsForDay(day)
          const today = isToday(day)
          return (
            <div
              key={day.toISOString()}
              className={`min-h-[200px] rounded border p-3 ${
                today ? 'bg-anta-highlight border-anta-border' : 'bg-anta-surface border-anta-border'
              } ${dayPosts.length > 0 ? 'border-l-2 border-l-anta-accent' : ''}`}
            >
              <div className="mb-3">
                <p className="font-mono text-xs text-anta-muted">{format(day, 'EEE')}</p>
                <p className={`font-syne text-lg font-bold ${today ? 'text-anta-accent' : 'text-anta-text'}`}>
                  {format(day, 'd')}
                </p>
              </div>

              <div className="space-y-2">
                {dayPosts.map((post) => (
                  <button
                    key={post.id}
                    onClick={() => setSelected(post)}
                    className="w-full text-left bg-anta-bg border border-anta-border rounded p-2 hover:border-anta-accent transition-colors"
                  >
                    <div className="flex items-center gap-1 mb-1 text-anta-muted">
                      {TYPE_ICONS[post.postType]}
                      <span
                        className={`text-xs font-mono px-1.5 py-0.5 rounded border ${STATUS_COLORS[post.status]}`}
                      >
                        {post.status}
                      </span>
                    </div>
                    <p className="text-anta-text text-xs font-mono leading-snug">
                      {post.topic.slice(0, 30)}{post.topic.length > 30 ? '…' : ''}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="fixed right-0 top-0 h-screen w-[360px] bg-anta-surface border-l border-anta-border z-40 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-syne font-bold text-anta-text">Post Detail</h2>
            <button onClick={() => setSelected(null)} className="text-anta-muted hover:text-anta-text">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <p className="font-mono text-xs text-anta-muted mb-1">TOPIC</p>
              <p className="text-anta-text text-sm font-semibold">{selected.topic}</p>
            </div>

            <div>
              <p className="font-mono text-xs text-anta-muted mb-1">CAPTION</p>
              <p className="text-anta-text text-xs leading-relaxed whitespace-pre-line">
                {selected.caption}
              </p>
            </div>

            {selected.postType === 'carousel' && (
              <div>
                <p className="font-mono text-xs text-anta-muted mb-1">SLIDES</p>
                <p className="text-anta-text text-xs">{selected.carouselSlides.length} slides</p>
              </div>
            )}

            {selected.hashtags.length > 0 && (
              <div>
                <p className="font-mono text-xs text-anta-muted mb-2">HASHTAGS</p>
                <div className="flex flex-wrap gap-1">
                  {selected.hashtags.slice(0, 10).map((tag) => (
                    <span key={tag} className="font-mono text-xs bg-anta-highlight text-anta-muted border border-anta-border rounded px-2 py-0.5">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selected.scheduledAt && (
              <div>
                <p className="font-mono text-xs text-anta-muted mb-1">SCHEDULED</p>
                <p className="text-anta-text text-xs font-mono">
                  {format(new Date(selected.scheduledAt), 'MMM d, yyyy @ h:mm a')}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-4 border-t border-anta-border">
              <button
                onClick={() => router.push(`/?topic=${encodeURIComponent(selected.topic)}&type=${selected.postType}`)}
                className="w-full py-2 font-mono text-xs border border-anta-border text-anta-muted rounded hover:border-anta-accent hover:text-anta-text transition-colors"
              >
                Edit
              </button>
              <button
                onClick={() => handlePostNow(selected.id)}
                className="w-full py-2 font-mono text-xs bg-anta-accent text-black font-bold rounded hover:bg-opacity-90"
              >
                Post Now
              </button>
              <button
                onClick={() => handleDelete(selected.id)}
                className="w-full py-2 font-mono text-xs border border-red-400/30 text-red-400 rounded hover:border-red-400 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => router.push('/')}
        className="fixed bottom-8 right-8 w-12 h-12 bg-anta-accent text-black rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-90 transition-opacity z-30"
      >
        <Plus size={20} />
      </button>
    </div>
  )
}
