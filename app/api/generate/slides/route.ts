import { NextRequest, NextResponse } from 'next/server'
import { generateCarouselSlides } from '@/lib/content-engine'

export async function POST(req: NextRequest) {
  const { topic } = await req.json()
  if (!topic) return NextResponse.json({ error: 'topic required' }, { status: 400 })

  try {
    const result = await generateCarouselSlides(topic)
    return NextResponse.json({ result })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
