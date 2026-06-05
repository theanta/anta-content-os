import { NextResponse } from 'next/server'
import { fetchAllTrends } from '@/lib/scraper-client'

export async function GET() {
  try {
    const result = await fetchAllTrends()
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Scraper offline' },
      { status: 503 }
    )
  }
}
