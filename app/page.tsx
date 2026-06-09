'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Platform, PostType, GeneratedContent, CarouselSlide } from '@/types'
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

const INSTAGRAM_TYPES: PostType[] = ['carousel', 'reel', 'single']
const LINKEDIN_TYPES: PostType[] = ['text_post', 'carousel', 'article', 'single']

function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
    </svg>
  )
}

function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  )
}

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={`bg-anta-highlight animate-pulse rounded ${className}`} />
  )
}

function DashboardInner() {
  const searchParams = useSearchParams()
  const [platform, setPlatform] = useState<Platform>('instagram')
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
    const plat = searchParams.get('platform') as Platform | null
    if (t) setTopic(decodeURIComponent(t))
    if (plat && ['instagram', 'linkedin'].includes(plat)) setPlatform(plat)
    if (type) {
      const allTypes: PostType[] = [...INSTAGRAM_TYPES, ...LINKEDIN_TYPES]
      if (allTypes.includes(type)) setPostType(type)
    }
  }, [searchParams])

  // Reset postType to platform default when switching platforms
  useEffect(() => {
    setPostType(platform === 'instagram' ? 'carousel' : 'text_post')
    setContent(null)
  }, [platform])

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
      const res = await fetch('/api/generate/all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, platform, postType }),
      })

      if (!res.ok) throw new Error(await res.text())
      const { caption, carouselSlides, reelScript, hashtags } = await res.json()

      setContent({ caption, carouselSlides, reelScript, hashtags, postType, platform })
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
          platform,
        }),
      })

      const post = await createRes.json()

      await fetch(`/api/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'scheduled', scheduled_at: scheduledAt }),
      })

      if (platform === 'instagram') {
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
      }

      showToast('Post scheduled successfully!')
    } catch {
      showToast('Failed to save post. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const todayTimes = POST_TIMES[new Date().getDay()]
  const availableTypes = platform === 'instagram' ? INSTAGRAM_TYPES : LINKEDIN_TYPES

  const contentLabel = platform === 'linkedin'
    ? (postType === 'article' ? 'Article Outline' : 'Post Copy')
    : 'Caption'

  const slidesLabel = platform === 'linkedin' ? 'Document Slides' : 'Slides'
  const hashtagNote = platform === 'linkedin' ? '5 focused professional hashtags' : `${content?.hashtags?.length ?? 0} hashtags`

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

        {/* Platform toggle */}
        <div>
          <label className="block font-mono text-xs text-anta-muted mb-2 uppercase tracking-wider">
            Platform
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setPlatform('instagram')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-xs rounded border transition-colors ${
                platform === 'instagram'
                  ? 'border-anta-accent text-anta-accent bg-anta-highlight'
                  : 'border-anta-border text-anta-muted hover:border-anta-muted'
              }`}
            >
              <InstagramIcon size={13} />
              Instagram
            </button>
            <button
              onClick={() => setPlatform('linkedin')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 font-mono text-xs rounded border transition-colors ${
                platform === 'linkedin'
                  ? 'border-[#0A66C2] text-[#0A66C2] bg-[#0A66C2]/10'
                  : 'border-anta-border text-anta-muted hover:border-anta-muted'
              }`}
            >
              <LinkedInIcon size={13} />
              LinkedIn
            </button>
          </div>
        </div>

        <div>
          <label className="block font-mono text-xs text-anta-muted mb-2 uppercase tracking-wider">
            Topic
          </label>
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              platform === 'linkedin'
                ? 'e.g. Why most engineering teams ship slower after adding AI tools'
                : 'e.g. Why most AI pipelines break at scale'
            }
            rows={3}
            className="w-full bg-anta-surface border border-anta-border rounded p-3 text-anta-text text-sm resize-none focus:outline-none focus:border-anta-accent placeholder:text-anta-muted"
          />
        </div>

        <div>
          <label className="block font-mono text-xs text-anta-muted mb-2 uppercase tracking-wider">
            Post Type
          </label>
          <div className="flex gap-2 flex-wrap">
            {availableTypes.map((type) => (
              <button
                key={type}
                onClick={() => setPostType(type)}
                className={`flex-1 py-2 font-mono text-xs rounded border transition-colors ${
                  postType === type
                    ? platform === 'linkedin'
                      ? 'border-[#0A66C2] text-[#0A66C2] bg-[#0A66C2]/10'
                      : 'border-anta-accent text-anta-accent bg-anta-highlight'
                    : 'border-anta-border text-anta-muted hover:border-anta-muted'
                }`}
              >
                {type === 'text_post' ? 'TEXT' : type === 'article' ? 'ARTICLE' : type.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !topic.trim()}
          className={`w-full py-3 font-mono text-sm font-bold rounded hover:bg-opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity ${
            platform === 'linkedin'
              ? 'bg-[#0A66C2] text-white'
              : 'bg-anta-accent text-black'
          }`}
        >
          <span className="flex items-center justify-center gap-2">
            <Zap size={16} />
            {loading ? 'Generating...' : `Generate ${platform === 'linkedin' ? 'LinkedIn' : 'Instagram'} Content`}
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
            {/* Platform badge */}
            <div className="flex items-center gap-2">
              {content.platform === 'linkedin' ? (
                <span className="flex items-center gap-1.5 font-mono text-xs text-[#0A66C2] bg-[#0A66C2]/10 border border-[#0A66C2]/30 rounded px-2 py-1">
                  <LinkedInIcon size={11} /> LinkedIn Content
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-mono text-xs text-anta-accent bg-anta-accent/10 border border-anta-accent/30 rounded px-2 py-1">
                  <InstagramIcon size={11} /> Instagram Content
                </span>
              )}
            </div>

            {/* Caption / Post copy */}
            <div className="bg-anta-surface border border-anta-border rounded p-4">
              <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">{contentLabel}</p>
              <p className="text-anta-text text-sm whitespace-pre-line leading-relaxed">
                {content.caption}
              </p>
            </div>

            {/* Carousel / Document slides */}
            {(postType === 'carousel') && (content.carouselSlides?.length ?? 0) > 0 && (
              <div>
                <p className="font-mono text-xs text-anta-muted mb-3 uppercase tracking-wider">
                  {slidesLabel} ({content.carouselSlides.length})
                </p>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {content.carouselSlides.map((slide: CarouselSlide) => (
                    <div
                      key={slide.slideNumber}
                      className="min-w-[200px] bg-anta-surface border border-anta-border rounded p-4 flex-shrink-0"
                    >
                      <p className={`font-mono text-xs mb-1 ${platform === 'linkedin' ? 'text-[#0A66C2]' : 'text-anta-accent'}`}>
                        {String(slide.slideNumber).padStart(2, '0')}
                      </p>
                      <p className="text-anta-text text-sm font-bold mb-2">{slide.title}</p>
                      <p className="text-anta-muted text-xs leading-relaxed">{slide.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reel script (Instagram only) */}
            {platform === 'instagram' && postType === 'reel' && (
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
                Hashtags ({hashtagNote})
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
                Schedule to Calendar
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
                className={`w-full py-3 font-mono text-sm font-bold rounded hover:bg-opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity ${
                  platform === 'linkedin'
                    ? 'bg-[#0A66C2] text-white'
                    : 'bg-anta-accent text-black'
                }`}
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
