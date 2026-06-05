import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { postSingleImage, postCarousel } from '@/lib/instagram'

export async function POST(req: NextRequest) {
  const { postId } = await req.json()
  if (!postId) return NextResponse.json({ error: 'postId required' }, { status: 400 })

  const { data: post, error } = await supabaseAdmin
    .from('posts')
    .select('*')
    .eq('id', postId)
    .single()

  if (error || !post) return NextResponse.json({ error: 'Post not found' }, { status: 404 })

  if (!['approved', 'scheduled'].includes(post.status)) {
    return NextResponse.json({ error: 'Post must be approved or scheduled' }, { status: 400 })
  }

  const hashtags = (post.hashtags as string[] ?? []).map((t: string) => `#${t}`).join(' ')
  const caption = `${post.caption ?? ''}\n\n${hashtags}`.trim()

  try {
    let instagramPostId: string

    if (post.post_type === 'carousel') {
      const slides = (post.carousel_slides as { imageUrl?: string }[] ?? [])
      const imageUrls = slides.map((s) => s.imageUrl).filter(Boolean) as string[]
      instagramPostId = await postCarousel(imageUrls, caption)
    } else {
      const slides = (post.carousel_slides as { imageUrl?: string }[] ?? [])
      const imageUrl = slides[0]?.imageUrl ?? ''
      instagramPostId = await postSingleImage(imageUrl, caption)
    }

    await supabaseAdmin
      .from('posts')
      .update({
        status: 'posted',
        instagram_post_id: instagramPostId,
        posted_at: new Date().toISOString(),
      })
      .eq('id', postId)

    return NextResponse.json({ success: true, instagramPostId })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
