import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendPostReminder } from '@/lib/email'
import { Post } from '@/types'

export async function GET() {
  const now = new Date()
  const in23hrs = new Date(now.getTime() + 23 * 60 * 60 * 1000)
  const in25hrs = new Date(now.getTime() + 25 * 60 * 60 * 1000)

  const { data: posts, error } = await supabaseAdmin
    .from('posts')
    .select('*')
    .eq('status', 'scheduled')
    .gte('scheduled_at', in23hrs.toISOString())
    .lte('scheduled_at', in25hrs.toISOString())

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let count = 0
  for (const post of posts ?? []) {
    try {
      await sendPostReminder(post as unknown as Post)
      count++
    } catch {
      // continue sending remaining reminders
    }
  }

  return NextResponse.json({ sent: count })
}
