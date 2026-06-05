import { NextRequest, NextResponse } from 'next/server'
import { generateCarouselImages } from '@/lib/scraper-client'
import { CarouselSlide } from '@/types'

export async function POST(req: NextRequest) {
  const { slides, postId }: { slides: CarouselSlide[]; postId: string } = await req.json()

  if (!slides || !postId) {
    return NextResponse.json({ error: 'slides and postId required' }, { status: 400 })
  }

  try {
    const imageUrls = await generateCarouselImages(slides, postId)

    const updatedSlides = slides.map((slide, i) => ({
      ...slide,
      imageUrl: imageUrls[i] ?? slide.imageUrl,
    }))

    await fetch(`${req.nextUrl.origin}/api/posts/${postId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ carousel_slides: updatedSlides }),
    })

    return NextResponse.json({ success: true, imageUrls })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 503 }
    )
  }
}
