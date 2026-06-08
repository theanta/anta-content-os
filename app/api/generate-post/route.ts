import { NextRequest, NextResponse } from 'next/server'
import { renderAndUploadSinglePost } from '@/lib/renderer'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const { topic, caption, postId }: { topic: string; caption: string; postId: string } =
    await req.json()

  if (!topic || !postId) {
    return NextResponse.json({ error: 'topic and postId required' }, { status: 400 })
  }

  try {
    const imageUrl = await renderAndUploadSinglePost(topic, caption ?? '', postId)

    await supabaseAdmin
      .from('posts')
      .update({
        carousel_slides: [{ slideNumber: 1, title: topic, body: '', imageUrl }],
      })
      .eq('id', postId)

    return NextResponse.json({ success: true, imageUrl })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
