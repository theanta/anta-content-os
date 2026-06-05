import Groq from 'groq-sdk'
import { CarouselSlide } from '@/types'
import { supabaseAdmin } from '@/lib/supabase'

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

export async function generateCaption(topic: string): Promise<string> {
  const context = await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram content strategist for ANTA — an AI and automation brand at anta.build. Tone: smart, sharp, forward-thinking. Not corporate. Write captions that feel native to Instagram.',
      },
      {
        role: 'user',
        content: `${context}Write a punchy Instagram caption about: ${topic}. Rules: hook first line (bold claim or question), 2-3 value lines with line breaks, 1 CTA line. Max 1-2 emojis. Max 180 words. No hashtags.`,
      },
    ],
  })

  return response.choices[0].message.content ?? ''
}

export async function generateCarouselSlides(topic: string): Promise<CarouselSlide[]> {
  const context = await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram content strategist for ANTA — an AI and automation brand at anta.build. Tone: smart, sharp, forward-thinking. Not corporate.',
      },
      {
        role: 'user',
        content: `${context}Create exactly 6 carousel slides about: ${topic}. Slide 1 = hook. Slides 2-5 = educational value. Slide 6 = CTA. Each slide: slideNumber (1-6), title (max 8 words), body (max 35 words). Return ONLY valid JSON array, no markdown fences.`,
      },
    ],
  })

  const raw = response.choices[0].message.content ?? '[]'
  const cleaned = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(cleaned) as CarouselSlide[]
}

export async function generateReelScript(topic: string): Promise<string> {
  const context = await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram content strategist for ANTA — an AI and automation brand at anta.build. Tone: smart, sharp, forward-thinking. Not corporate.',
      },
      {
        role: 'user',
        content: `${context}Write a 45-second reel script about: ${topic}. Timestamp every 5 seconds. Hook in first 2 seconds. Fast cuts. Text-on-screen style. End with follow CTA.`,
      },
    ],
  })

  return response.choices[0].message.content ?? ''
}

export async function generateHashtags(topic: string): Promise<string[]> {
  const context = await getTopPerformingContext()

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [
      {
        role: 'system',
        content:
          'You are an Instagram hashtag strategist for ANTA — an AI and automation brand at anta.build.',
      },
      {
        role: 'user',
        content: `${context}Generate exactly 25 hashtags for: ${topic}. Mix: 5 mega (>1M posts), 10 mid (100k-1M), 10 niche AI/automation/architecture focused. No # symbol. Return ONLY valid JSON array.`,
      },
    ],
  })

  const raw = response.choices[0].message.content ?? '[]'
  const cleaned = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(cleaned) as string[]
}
