import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPostInsights } from '@/lib/instagram'

export async function POST() {
  const { data: posts, error } = await supabaseAdmin
    .from('posts')
    .select('id, instagram_post_id')
    .eq('status', 'posted')
    .not('instagram_post_id', 'is', null)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let synced = 0
  for (const post of posts ?? []) {
    try {
      const { reach, saved } = await getPostInsights(post.instagram_post_id as string)
      await supabaseAdmin
        .from('posts')
        .update({ reach, saves: saved })
        .eq('id', post.id)
      synced++
    } catch {
      // continue syncing remaining posts
    }
  }

  return NextResponse.json({ synced })
}
