import { NextRequest, NextResponse } from 'next/server'
import { generateAll, generateLinkedInAll } from '@/lib/content-engine'
import { Platform, PostType } from '@/types'

export async function POST(req: NextRequest) {
  const { topic, platform, postType } = await req.json() as {
    topic: string
    platform?: Platform
    postType?: PostType
  }

  if (!topic) return NextResponse.json({ error: 'topic required' }, { status: 400 })

  try {
    if (platform === 'linkedin') {
      const linkedInPostType = (postType as 'text_post' | 'article' | 'carousel' | 'single') ?? 'text_post'
      const result = await generateLinkedInAll(topic, linkedInPostType)
      return NextResponse.json(result)
    }

    const result = await generateAll(topic)
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
