'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { PostType, GeneratedContent, CarouselSlide } from '@/types'
import { Zap, AlertCircle } from 'lucide-react'

const POST_TIMES: Record<number, string[]> = {
  0: ['11:00 AM', '3:00 PM', '7:00 PM'],
  1: ['8:00 AM', '12:00 PM', '6:00 PM'],
  2: ['9:00 AM', '1:00 PM', '7:00 PM'],
  3: ['8:00 AM', '12:00 PM', '6:00 PM'],
  4: ['9:00 AM', '2:00 PM', '7:00 PM'],
  5: ['10:00 AM', '2:00 PM', '8:00 PM'],
  6: ['11:00 AM', '3:00 PM', '7:00 PM'],
}

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={`bg-anta-highlight animate-pulse rounded ${className}`} />
  )
}

function DashboardInner() {
  const searchParams = useSearchParams()
  const [topic, setTopic] = useState('')
  const [postType, setPostType] = useState<PostType>('carousel')
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState<GeneratedContent | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const t = searchParams.get('topic')
    const type = searchParams.get('type') as PostType | null
    if (t) setTopic(decodeURIComponent(t))
    if (type && ['carousel', 'reel', 'single'].includes(type)) setPostType(type)
  }, [searchParams])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  async function handleGenerate() {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setContent(null)

    try {
      const [captionRes, slidesRes, scriptRes, hashtagsRes] = await Promise.all([
        fetch('/api/generate/caption', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic }),
        }),
        fetch('/api/generate/slides', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic }),
        }),
        fetch('/api/generate/reel-script', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic }),
        }),
        fetch('/api/generate/hashtags', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic }),
        }),
      ])

      const [caption, slides, reelScript, hashtags] = await Promise.all([
        captionRes.json(),
        slidesRes.json(),
        scriptRes.json(),
        hashtagsRes.json(),
      ])

      setContent({
        caption: caption.result,
        carouselSlides: slides.result,
        reelScript: reelScript.result,
        hashtags: hashtags.result,
        postType,
      })
    } catch {
      setError('Generation failed. Check your GROQ_API_KEY and try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleApproveAndSchedule() {
    if (!content || !scheduleDate || !scheduleTime) return
    setSaving(true)

    try {
      const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`).toISOString()

      const createRes = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          caption: content.caption,
          hashtags: content.hashtags,
          carousel_slides: content.carouselSlides,
          reel_script: content.reelScript,
          post_type: postType,
        }),
      })

      const post = await createRes.json()

      await fetch(`/api/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'scheduled', scheduled_at: scheduledAt }),
      })

      if (postType === 'carousel') {
        showToast('Generating carousel images...')
        fetch('/api/generate-carousel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slides: content.carouselSlides, postId: post.id }),
        }).catch(() => showToast('Image generation failed. Try again.'))
      }

      if (postType === 'single') {
        showToast('Generating post image...')
        fetch('/api/generate-post', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, caption: content.caption, postId: post.id }),
        }).catch(() => showToast('Image generation failed. Try again.'))
      }

      showToast('Post scheduled successfully!')
    } catch {
      showToast('Failed to save post. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const todayTimes = POST_TIMES[new Date().getDay()]

  return (
    <div className="flex gap-6 h-full relative">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-anta-surface border border-anta-accent text-anta-accent font-mono text-sm px-4 py-3 rounded">
          {toast}
        </div>
      )}

      {/* Left panel */}
      <div className="w-2/5 flex flex-col gap-5">
        <div>
          <label className="block font-mono text-xs text-anta-muted mb-2 uppercase tracking-wider">
            Topic
          </label>
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Why most AI pipelines break at scale"
            rows={3}
            className="w-full bg-anta-surface border border-anta-border rounded p-3 text-anta-text text-sm resize-none focus:outline-none focus:border-anta-accent placeholder:text-anta-muted"
          />
        </div>

        <div>
          <label className="block font-mono text-xs text-anta-muted mb-2 uppercase tracking-wider">
            Post Type
          </label>
          <div className="flex gap-2">
            {(['carousel', 'reel', 'single'] as PostType[]).map((type) => (
              <button
                key={type}
                onClick={() => setPostType(type)}
                className={`flex-1 py-2 font-mono text-xs rounded border transition-colors ${
                  postType === type
                    ? 'border-anta-accent text-anta-accent bg-anta-highlight'
                    : 'border-anta-border text-anta-muted hover:border-anta-muted'
                }`}
              >
                {type.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !topic.trim()}
          className="w-full py-3 bg-anta-accent text-black font-mono text-sm font-bold rounded hover:bg-opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
        >
          <span className="flex items-center justify-center gap-2">
            <Zap size={16} />
            {loading ? 'Generating...' : 'Generate'}
          </span>
        </button>

        <div>
          <p className="font-mono text-xs text-anta-muted mb-2 uppercase tracking-wider">
            Today&apos;s Best Times
          </p>
          <div className="flex gap-2">
            {todayTimes.map((t) => (
              <span
                key={t}
                onClick={() => setScheduleTime(
                  t.replace(' AM', '').replace(' PM', '').split(':').map((v, i) =>
                    i === 0 && t.includes('PM') && v !== '12' ? String(parseInt(v) + 12) : v.padStart(2, '0')
                  ).join(':')
                )}
                className="flex-1 text-center font-mono text-xs bg-anta-surface border border-anta-border rounded py-2 text-anta-muted cursor-pointer hover:border-anta-accent hover:text-anta-accent transition-colors"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-400 font-mono text-xs bg-red-400/10 border border-red-400/20 rounded p-3">
            <AlertCircle size={14} />
            {error}
          </div>
        )}
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col gap-5 overflow-y-auto">
        {loading && (
          <div className="space-y-4">
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-24" />
            <SkeletonBlock className="h-16" />
          </div>
        )}

        {!loading && content && (
          <>
            {/* Caption */}
            <div className="bg-anta-surface border border-anta-border rounded p-4">
              <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">Caption</p>
              <p className="text-anta-text text-sm whitespace-pre-line leading-relaxed">
                {content.caption}
              </p>
            </div>

            {/* Carousel slides */}
            {postType === 'carousel' && (content.carouselSlides?.length ?? 0) > 0 && (
              <div>
                <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">
                  Slides ({content.carouselSlides.length})
                </p>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {content.carouselSlides.map((slide: CarouselSlide) => (
                    <div
                      key={slide.slideNumber}
                      className="min-w-[200px] bg-anta-surface border border-anta-border rounded p-4 flex-shrink-0"
                    >
                      <p className="font-mono text-xs text-anta-accent mb-1">
                        {String(slide.slideNumber).padStart(2, '0')}
                      </p>
                      <p className="text-anta-text text-sm font-bold mb-2">{slide.title}</p>
                      <p className="text-anta-muted text-xs leading-relaxed">{slide.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reel script */}
            {postType === 'reel' && (
              <div className="bg-anta-surface border border-anta-border rounded p-4">
                <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">
                  Reel Script
                </p>
                <pre className="text-anta-text text-xs font-mono whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-64">
                  {content.reelScript}
                </pre>
              </div>
            )}

            {/* Hashtags */}
            <div className="bg-anta-surface border border-anta-border rounded p-4">
              <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">
                Hashtags ({content.hashtags?.length ?? 0})
              </p>
              <div className="flex flex-wrap gap-2">
                {content.hashtags?.map((tag: string) => (
                  <span
                    key={tag}
                    className="font-mono text-xs bg-anta-highlight text-anta-muted border border-anta-border rounded px-2 py-1"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Schedule */}
            <div className="bg-anta-surface border border-anta-border rounded p-4">
              <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">
                Schedule
              </p>
              <div className="flex gap-3 mb-4">
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="flex-1 bg-anta-bg border border-anta-border rounded p-2 text-anta-text text-sm font-mono focus:outline-none focus:border-anta-accent"
                />
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="flex-1 bg-anta-bg border border-anta-border rounded p-2 text-anta-text text-sm font-mono focus:outline-none focus:border-anta-accent"
                />
              </div>
              <button
                onClick={handleApproveAndSchedule}
                disabled={saving || !scheduleDate || !scheduleTime}
                className="w-full py-3 bg-anta-accent text-black font-mono text-sm font-bold rounded hover:bg-opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              >
                {saving ? 'Saving...' : 'Approve & Schedule'}
              </button>
            </div>
          </>
        )}

        {!loading && !content && (
          <div className="flex items-center justify-center h-64 border border-dashed border-anta-border rounded text-anta-muted font-mono text-sm">
            Enter a topic and hit Generate
          </div>
        )}
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <Suspense fallback={<div className="text-anta-muted font-mono text-sm">Loading...</div>}>
      <DashboardInner />
    </Suspense>
  )
}
