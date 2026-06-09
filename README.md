# ANTA Instagram OS

An internal content operating system for [@anta.build](https://instagram.com/anta.build) — automating trend discovery, AI-generated content, and multi-platform scheduling across Instagram and LinkedIn.

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Next.js 14 App Router  (:3000)                          │
│  Dashboard · Calendar · Trends · Analytics               │
│                                                          │
│  API Routes (/api/*)                                     │
│  ├── content generation  (Groq LLM)                      │
│  ├── post management     (Supabase)                      │
│  ├── scheduler           (cron scripts)                  │
│  └── platform publishing (Instagram Graph API)           │
└────────────────────┬─────────────────────────────────────┘
                     │ HTTP + x-service-secret
┌────────────────────▼─────────────────────────────────────┐
│  Python FastAPI Scraper Service  (:8001)                 │
│  ├── /trends          (RSS + Google Trends)              │
│  ├── /linkedin-trends (LinkedIn feed scraping)           │
│  ├── /carousel        (slide image rendering)            │
│  └── /analyzer        (post performance analysis)        │
└──────────────────────────────────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────────────┐
│  Supabase                                                │
│  ├── posts table     (drafts → approved → posted)        │
│  ├── trends table    (scraped trend cache)               │
│  └── file storage    (carousel images, OG assets)        │
└──────────────────────────────────────────────────────────┘
```

**Key constraint:** The Python service authenticates all POST requests via `x-service-secret`. Never call it directly from the browser — only from Next.js server-side routes.

## Stack

| Layer | Technology |
|---|---|
| Frontend + API | Next.js 14 (App Router), TypeScript strict |
| AI Generation | Groq SDK — `llama-3.3-70b-versatile` / `llama-3.1-8b-instant` |
| Scraper Service | Python 3, FastAPI, uvicorn |
| Database | Supabase (Postgres + Storage) |
| Email | Resend |
| Scheduler | Node.js cron scripts |
| Styling | Tailwind CSS, Syne + Space Mono |

## Content Workflows

### Instagram
| Type | Description |
|---|---|
| `carousel` | 6-slide educational carousel with hook → value → CTA structure |
| `reel` | 45-second timestamped script with fast-cut style |
| `single` | Single image post with caption |

### LinkedIn
| Type | Description |
|---|---|
| `text_post` | ~250-word authoritative post with engagement question CTA |
| `article` | Outline + full intro for long-form content |
| `carousel` | 8-slide professional document carousel |

All generation is context-aware — the engine pulls the top 5 highest-save posts from Supabase and feeds them as examples to every Groq prompt.

### Post Lifecycle
```
draft → approved → scheduled → posted
```

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- Supabase project
- Groq API key
- Instagram Graph API credentials (for publishing)

### Environment Variables

Create `.env.local` at the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=

# Groq
GROQ_API_KEY=

# Instagram Graph API
INSTAGRAM_BUSINESS_ACCOUNT_ID=
INSTAGRAM_ACCESS_TOKEN=

# Internal service auth
SERVICE_SECRET=           # shared secret between Next.js and scraper service
SCRAPER_SERVICE_URL=http://localhost:8001

# Email (Resend)
RESEND_API_KEY=
REMINDER_EMAIL=

# CORS (scraper service, comma-separated)
ALLOWED_ORIGINS=http://localhost:3000
```

### Install & Run

**Next.js:**
```bash
npm install
npm run dev
```

**Python scraper service:**
```bash
cd scraper-service
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

**Run everything at once:**
```bash
npm run start-all
# starts: Next.js · scraper · scheduler · reminder daemon
```

**Check service health:**
```bash
npm run status
```

## Project Structure

```
anta-insta-os/
├── app/
│   ├── api/
│   │   ├── generate/          # caption, hashtags, slides, reel-script, all
│   │   ├── generate-carousel/ # carousel image generation
│   │   ├── generate-post/     # full post generation (Instagram + LinkedIn)
│   │   ├── posts/             # CRUD — list, get by id, update
│   │   ├── post-to-instagram/ # Instagram Graph API publish
│   │   ├── scheduler/         # manual scheduler trigger
│   │   ├── send-reminders/    # email reminder dispatch
│   │   ├── sync-analytics/    # pull Instagram insights into Supabase
│   │   ├── analytics-insight/ # AI-generated performance summary
│   │   ├── trends/            # proxy to scraper /trends
│   │   ├── health-check/      # liveness check
│   │   └── test-connection/   # Supabase connectivity test
│   ├── analytics/             # analytics dashboard page
│   ├── calendar/              # content calendar page
│   ├── trends/                # trend discovery page
│   └── page.tsx               # dashboard home
├── components/
│   └── Sidebar.tsx
├── lib/
│   ├── content-engine.ts      # all Groq generation logic
│   ├── groq-models.ts         # model constants
│   ├── instagram.ts           # Graph API client
│   ├── renderer.ts            # OG image / single post rendering
│   ├── slide-renderer.tsx     # carousel slide rendering (React → image)
│   ├── scraper-client.ts      # HTTP client for scraper service
│   ├── supabase.ts            # Supabase client (anon + admin)
│   ├── email.ts               # Resend email helpers
│   ├── env.ts                 # env var validation
│   └── logger.ts              # structured logger
├── scraper-service/
│   ├── main.py                # FastAPI app, CORS, secret auth middleware
│   └── routers/
│       ├── trends.py          # RSS feeds + Google Trends
│       ├── linkedin_trends.py # LinkedIn content scraping
│       ├── carousel.py        # Pillow-based image rendering
│       └── analyzer.py        # post performance analysis
├── types/
│   └── index.ts               # Post, Trend, ContentSuggestion, Platform types
└── scripts/
    ├── run-scheduler.mjs      # scheduled publish cron
    └── run-reminders.mjs      # approval reminder emails
```

## AI Models

| Task | Model |
|---|---|
| Caption, reel script, carousel slides | `llama-3.3-70b-versatile` |
| Hashtags, trend summaries | `llama-3.1-8b-instant` |

Do not use `llama-3.1-70b-versatile` or `mixtral-8x7b-32768` — both are decommissioned on Groq.

## Design Tokens

```
Background:  #06080C
Surface:     #0B1018
Border:      #182030
Accent:      #00FFB2
Text:        #E0EAF5
Muted:       #3E5570

Headings:    Syne
Labels/Code: Space Mono
```

## Contributing

- TypeScript strict mode — no `any` types
- All API keys via environment variables — never hardcoded
- Every external call (Groq, Supabase, Instagram API, scraper service) must have error handling
- Post types: `carousel | reel | single | text_post | article`
- Post statuses: `draft | approved | scheduled | posted`
- Platform support: `instagram | linkedin`
