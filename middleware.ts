import { NextRequest, NextResponse } from 'next/server'

const WINDOW_MS = 60_000
const MAX_REQUESTS = 60

// In-memory store: ip → list of request timestamps within the window
const ipTimestamps = new Map<string, number[]>()

export function middleware(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'

  const now = Date.now()
  const windowStart = now - WINDOW_MS
  const timestamps = (ipTimestamps.get(ip) ?? []).filter((t) => t > windowStart)

  if (timestamps.length >= MAX_REQUESTS) {
    return NextResponse.json(
      { error: 'Too many requests. Try again in a minute.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    )
  }

  timestamps.push(now)
  ipTimestamps.set(ip, timestamps)

  return NextResponse.next()
}

export const config = {
  matcher: '/api/:path*',
}
