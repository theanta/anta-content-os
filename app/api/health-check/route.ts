import { NextResponse } from 'next/server'

export async function GET() {
  let scraperOnline = false

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2000)

    const res = await fetch(`${process.env.SCRAPER_SERVICE_URL}/health`, {
      signal: controller.signal,
    })
    clearTimeout(timeout)
    scraperOnline = res.ok
  } catch {
    scraperOnline = false
  }

  const instagramConnected = Boolean(
    process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_ACCESS_TOKEN !== 'replace_me'
  )

  return NextResponse.json({ scraperOnline, instagramConnected })
}
