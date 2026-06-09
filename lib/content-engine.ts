import Groq from 'groq-sdk'
import { CarouselSlide } from '@/types'
import { supabaseAdmin } from '@/lib/supabase'
import { GROQ_MODELS } from '@/lib/groq-models'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function getTopPerformingContext(): Promise<string> {
  try {
    const { data } = await supabaseAdmin
      .from('posts')
      .select('topic, caption, post_type, saves')
      .gt('saves', 0)
      .order('saves', { ascending: false })
      .limit(5)

    if (!data || data.length === 0) return ''

    const formatted = data
      .map((p) => `- Topic: "${p.topic}" | Type: ${p.post_type} | Saves: ${p.saves}`)
      .join('\n')

    return `Top performing posts for reference:\n${formatted}\n\n`
  } catch {
    return ''
  }
}

// ── Instagram generators ───────────────────────────────────────────────────────

export async function generateCaption(topic: string, context?: string): Promise<string> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.CONTENT,
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram content strategist for ANTA — an AI and automation brand at anta.build. Tone: smart, sharp, forward-thinking. Not corporate. Write captions that feel native to Instagram.',
      },
      {
        role: 'user',
        content: `${ctx}Write a punchy Instagram caption about: ${topic}. Rules: hook first line (bold claim or question), 2-3 value lines with line breaks, 1 CTA line. Max 1-2 emojis. Max 180 words. No hashtags.`,
      },
    ],
  })

  return response.choices[0].message.content ?? ''
}

export async function generateCarouselSlides(topic: string, context?: string): Promise<CarouselSlide[]> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.CONTENT,
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram content strategist for ANTA — an AI and automation brand at anta.build. Tone: smart, sharp, forward-thinking. Not corporate.',
      },
      {
        role: 'user',
        content: `${ctx}Create exactly 6 carousel slides about: ${topic}. Slide 1 = hook. Slides 2-5 = educational value. Slide 6 = CTA. Each slide: slideNumber (1-6), title (max 8 words), body (max 35 words). Return ONLY valid JSON array, no markdown fences.`,
      },
    ],
  })

  const raw = response.choices[0].message.content ?? '[]'
  const cleaned = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(cleaned) as CarouselSlide[]
}

export async function generateReelScript(topic: string, context?: string): Promise<string> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.CONTENT,
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram content strategist for ANTA — an AI and automation brand at anta.build. Tone: smart, sharp, forward-thinking. Not corporate.',
      },
      {
        role: 'user',
        content: `${ctx}Write a 45-second reel script about: ${topic}. Timestamp every 5 seconds. Hook in first 2 seconds. Fast cuts. Text-on-screen style. End with follow CTA.`,
      },
    ],
  })

  return response.choices[0].message.content ?? ''
}

export async function generateHashtags(topic: string, context?: string): Promise<string[]> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.FAST,
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram hashtag strategist for ANTA — an AI and automation brand at anta.build.',
      },
      {
        role: 'user',
        content: `${ctx}Generate exactly 25 hashtags for: ${topic}. Mix: 5 mega (>1M posts), 10 mid (100k-1M), 10 niche AI/automation/architecture focused. No # symbol. Return ONLY valid JSON array.`,
      },
    ],
  })

  const raw = response.choices[0].message.content ?? '[]'
  const cleaned = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(cleaned) as string[]
}

export async function generateAll(topic: string): Promise<{
  caption: string
  carouselSlides: CarouselSlide[]
  reelScript: string
  hashtags: string[]
}> {
  const context = await getTopPerformingContext()
  const [caption, carouselSlides, reelScript, hashtags] = await Promise.all([
    generateCaption(topic, context),
    generateCarouselSlides(topic, context),
    generateReelScript(topic, context),
    generateHashtags(topic, context),
  ])
  return { caption, carouselSlides, reelScript, hashtags }
}

// ── LinkedIn generators ────────────────────────────────────────────────────────

export async function generateLinkedInPost(topic: string, context?: string): Promise<string> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.CONTENT,
    messages: [
      {
        role: 'system',
        content:
          'You are a LinkedIn content strategist for ANTA — an AI and automation brand at anta.build. Audience: tech leaders, developers, architects, founders. Tone: authoritative, insightful, thought-provoking. Not corporate. Not clickbait. Write posts that earn genuine professional engagement.',
      },
      {
        role: 'user',
        content: `${ctx}Write a high-performing LinkedIn post about: ${topic}. Structure: strong opening line (bold insight or contrarian take), 3-4 short paragraphs of value/story, clear takeaway, 1 engaging question CTA. Use line breaks. Max 250 words. No emojis. No hashtags in body.`,
      },
    ],
  })

  return response.choices[0].message.content ?? ''
}

export async function generateLinkedInArticle(topic: string, context?: string): Promise<string> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.CONTENT,
    messages: [
      {
        role: 'system',
        content:
          'You are a LinkedIn article writer for ANTA — an AI and automation brand at anta.build. Audience: senior engineers, CTOs, technical founders. Tone: expert, analytical, practical. Write articles that establish authority.',
      },
      {
        role: 'user',
        content: `${ctx}Write a LinkedIn article outline + intro paragraph about: ${topic}. Include: compelling title, 5-section outline with one-line descriptions each, full intro paragraph (150 words). Format: Title, then Outline: (numbered sections), then Intro: (full paragraph).`,
      },
    ],
  })

  return response.choices[0].message.content ?? ''
}

export async function generateLinkedInCarouselSlides(topic: string, context?: string): Promise<CarouselSlide[]> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.CONTENT,
    messages: [
      {
        role: 'system',
        content:
          'You are a LinkedIn document carousel creator for ANTA — an AI and automation brand at anta.build. Tone: professional, data-driven, insightful. Each slide should stand on its own as a key insight.',
      },
      {
        role: 'user',
        content: `${ctx}Create exactly 8 LinkedIn carousel document slides about: ${topic}. Slide 1 = bold title/hook. Slides 2-7 = one key insight or framework each. Slide 8 = summary + follow CTA. Each: slideNumber (1-8), title (max 10 words, professional), body (max 40 words, specific insight). Return ONLY valid JSON array, no markdown fences.`,
      },
    ],
  })

  const raw = response.choices[0].message.content ?? '[]'
  const cleaned = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(cleaned) as CarouselSlide[]
}

export async function generateLinkedInHashtags(topic: string, context?: string): Promise<string[]> {
  const ctx = context !== undefined ? context : await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: GROQ_MODELS.FAST,
    messages: [
      {
        role: 'system',
        content:
          'You are a LinkedIn hashtag strategist for ANTA — an AI and automation brand at anta.build.',
      },
      {
        role: 'user',
        content: `${ctx}Generate exactly 5 LinkedIn hashtags for: ${topic}. Pick high-follow professional hashtags relevant to AI, automation, software architecture, and tech leadership. No # symbol. Return ONLY valid JSON array.`,
      },
    ],
  })

  const raw = response.choices[0].message.content ?? '[]'
  const cleaned = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(cleaned) as string[]
}

export async function generateLinkedInAll(topic: string, postType: 'text_post' | 'article' | 'carousel' | 'single'): Promise<{
  caption: string
  carouselSlides: CarouselSlide[]
  reelScript: string
  hashtags: string[]
}> {
  const context = await getTopPerformingContext()

  const captionPromise = postType === 'article'
    ? generateLinkedInArticle(topic, context)
    : generateLinkedInPost(topic, context)

  const slidesPromise = postType === 'carousel'
    ? generateLinkedInCarouselSlides(topic, context)
    : Promise.resolve([] as CarouselSlide[])

  const [caption, carouselSlides, hashtags] = await Promise.all([
    captionPromise,
    slidesPromise,
    generateLinkedInHashtags(topic, context),
  ])

  return { caption, carouselSlides, reelScript: '', hashtags }
}
