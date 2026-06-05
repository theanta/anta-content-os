import { NextResponse } from 'next/server'
import axios from 'axios'

export async function GET() {
  try {
    const { data } = await axios.get('https://graph.facebook.com/v18.0/me', {
      params: { access_token: process.env.INSTAGRAM_ACCESS_TOKEN },
    })
    return NextResponse.json({ connected: true, name: data.name, id: data.id })
  } catch (err) {
    return NextResponse.json(
      { connected: false, error: String(err) },
      { status: 401 }
    )
  }
}
