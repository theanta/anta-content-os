import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const secret = req.headers.get('x-scheduler-secret')
  if (secret !== process.env.SCHEDULER_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000)

  const { data: posts, error } = await supabaseAdmin
    .from('posts')
    .select('id')
    .eq('status', 'scheduled')
    .gte('scheduled_at', tenMinutesAgo.toISOString())
    .lte('scheduled_at', now.toISOString())

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let succeeded = 0
  let failed = 0

  for (const post of posts ?? []) {
    try {
      const res = await fetch(`${req.nextUrl.origin}/api/post-to-instagram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id }),
      })
      if (res.ok) succeeded++
      else failed++
    } catch {
      failed++
    }
  }

  return NextResponse.json({ processed: (posts ?? []).length, succeeded, failed })
}
