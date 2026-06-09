import { NextRequest, NextResponse } from 'next/server'
import { fetchAllTrends, fetchLinkedInTrends } from '@/lib/scraper-client'
import { Trend, ContentSuggestion } from '@/types'

const CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes

let instagramCache: { trends: Trend[]; suggestions: ContentSuggestion[] } | null = null
let instagramCachedAt = 0

let linkedinCache: { trends: Trend[]; suggestions: ContentSuggestion[] } | null = null
let linkedinCachedAt = 0

export async function GET(req: NextRequest) {
  const refresh = req.nextUrl.searchParams.get('refresh') === 'true'
  const platform = req.nextUrl.searchParams.get('platform') ?? 'instagram'
  const now = Date.now()

  if (platform === 'linkedin') {
    if (!refresh && linkedinCache && now - linkedinCachedAt < CACHE_TTL_MS) {
      return NextResponse.json(linkedinCache)
    }
    try {
      const result = await fetchLinkedInTrends()
      linkedinCache = result
      linkedinCachedAt = Date.now()
      return NextResponse.json(result)
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : 'Scraper offline' },
        { status: 503 }
      )
    }
  }

  if (!refresh && instagramCache && now - instagramCachedAt < CACHE_TTL_MS) {
    return NextResponse.json(instagramCache)
  }

  try {
    const result = await fetchAllTrends()
    instagramCache = result
    instagramCachedAt = Date.now()
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Scraper offline' },
      { status: 503 }
    )
  }
}
