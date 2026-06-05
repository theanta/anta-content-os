# ANTA Instagram OS — Project Memory

## Brand
- Name: ANTA (Automating Next-Gen Timeless Architecture)
- Instagram: @anta.build
- Website: theanta.com
- Niche: AI, automation, software architecture, tech
- Tone: smart, sharp, forward-thinking — not corporate

## Architecture
- Next.js 14 App Router + TypeScript on :3000
- Python FastAPI scraper service on :8001
- Next.js calls Python service via HTTP at SCRAPER_SERVICE_URL
- Supabase for all data + file storage
- Groq for all AI generation

## Groq Models
- Captions + Reel scripts + Carousel slides: llama-3.3-70b-versatile
- Trend summaries: llama-3.1-8b-instant
- Hashtags: llama-3.1-8b-instant
- Note: llama-3.1-70b-versatile and mixtral-8x7b-32768 are decommissioned

## Design
- bg: #06080C surface: #0B1018 border: #182030
- accent: #00FFB2 text: #E0EAF5 muted: #3E5570
- Fonts: Syne (headings) + Space Mono (labels/code)
- No purple gradients. No generic AI aesthetics.
- Tool feel — not a toy.

## Rules
- All API keys via env vars only — never hardcode
- All Groq prompts include ANTA brand + tone context
- Caption format: Hook → Value → CTA
- Error handling on every external call
- TypeScript strict — no any types
- Post types: carousel | reel | single
- Post statuses: draft | approved | scheduled | posted