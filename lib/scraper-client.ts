import { CarouselSlide, Trend, ContentSuggestion } from '@/types'

const BASE_URL = process.env.SCRAPER_SERVICE_URL ?? 'http://localhost:8001'
const SECRET = process.env.SCRAPER_SERVICE_SECRET ?? ''

function headers() {
  return {
    'Content-Type': 'application/json',
    'x-service-secret': SECRET,
  }
}

function unreachable(): never {
  throw new Error('Python scraper service unreachable. Start it: cd scraper-service && python main.py')
}

export async function generateCarouselImages(
  slides: CarouselSlide[],
  postId: string
): Promise<string[]> {
  try {
    const res = await fetch(`${BASE_URL}/carousel/generate`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ slides, postId }),
    })
    if (!res.ok) unreachable()
    const data = await res.json()
    return data.imageUrls as string[]
  } catch (err) {
    if (err instanceof Error && err.message.includes('scraper service')) throw err
    unreachable()
  }
}

export async function fetchAllTrends(): Promise<{
  trends: Trend[]
  suggestions: ContentSuggestion[]
}> {
  try {
    const res = await fetch(`${BASE_URL}/analyzer/full-pipeline`, {
      headers: { 'x-service-secret': SECRET },
    })
    if (!res.ok) unreachable()
    return await res.json()
  } catch (err) {
    if (err instanceof Error && err.message.includes('scraper service')) throw err
    unreachable()
  }
}

export async function fetchLinkedInTrends(): Promise<{
  trends: Trend[]
  suggestions: ContentSuggestion[]
}> {
  try {
    const res = await fetch(`${BASE_URL}/analyzer/linkedin-pipeline`, {
      headers: { 'x-service-secret': SECRET },
    })
    if (!res.ok) unreachable()
    return await res.json()
  } catch (err) {
    if (err instanceof Error && err.message.includes('scraper service')) throw err
    unreachable()
  }
}

export async function checkScraperHealth(): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2000)
    const res = await fetch(`${BASE_URL}/health`, { signal: controller.signal })
    clearTimeout(timeout)
    return res.ok
  } catch {
    return false
  }
}
