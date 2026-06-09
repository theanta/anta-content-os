import { NextRequest, NextResponse } from 'next/server'
import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

const CACHE_TTL_MS = 10 * 60 * 1000

// Cache keyed by summary string — avoids re-calling Groq when posts haven't changed
const cache = new Map<string, { insight: string; at: number }>()

export async function POST(req: NextRequest) {
  const { summary } = await req.json()

  const hit = cache.get(summary)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return NextResponse.json({ insight: hit.insight })
  }

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'user',
          content: `Based on this Instagram performance data for ANTA, write 2 sharp sentences about what content is working and what to post more of. Keep it specific and actionable.\n\n${summary}`,
        },
      ],
    })

    const insight = response.choices[0].message.content ?? ''
    cache.set(summary, { insight, at: Date.now() })
    return NextResponse.json({ insight })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
