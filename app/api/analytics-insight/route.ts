import { NextRequest, NextResponse } from 'next/server'
import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(req: NextRequest) {
  const { summary } = await req.json()

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'user',
          content: `Based on this Instagram performance data for ANTA, write 2 sharp sentences about what content is working and what to post more of. Keep it specific and actionable.\n\n${summary}`,
        },
      ],
    })

    return NextResponse.json({ insight: response.choices[0].message.content })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
