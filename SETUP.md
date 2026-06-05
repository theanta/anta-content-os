# ANTA Instagram OS — Setup Guide

## Step 1 — Fill in `.env.local`

Open `.env.local` and replace every `replace_me` value:

| Key | Where to get it |
|-----|----------------|
| `GROQ_API_KEY` | console.groq.com → API Keys → Create |
| `NEXT_PUBLIC_SUPABASE_URL` | supabase.com → your project → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → anon / public key |
| `SUPABASE_SERVICE_KEY` | Settings → API → service_role key (secret) |
| `RESEND_API_KEY` | resend.com → API Keys → Create |
| `SCRAPER_SERVICE_SECRET` | any random string, e.g. `anta-scraper-secret-123` |
| `SCHEDULER_SECRET` | any random string, e.g. `anta-scheduler-secret-456` |

`INSTAGRAM_ACCESS_TOKEN` and `INSTAGRAM_BUSINESS_ID` can stay as `replace_me` until Step 6.

---

## Step 2 — Supabase: run schema + create bucket

In your browser at supabase.com → your project:

1. **SQL Editor** → New query → paste the full contents of `supabase/schema.sql` → **Run**
2. **Storage** → **New bucket** → name: `carousel-images` → toggle **Public** → **Create**

---

## Step 3 — Python service setup

Run in a second terminal tab:

```bash
cd /Users/anadithakur/Documents/Claude/Projects/anta-insta-os
mkdir scraper-service
cd scraper-service
python3 -m venv venv
source venv/bin/activate
which python  # should show a path inside venv/
```

---

## Step 4 — Start the Next.js app

Once Steps 1–2 are done:

```bash
npm run dev
```

Open localhost:3000. The sidebar status dots show:
- **Instagram** — red until Step 6 (token setup)
- **Scraper** — red until Step 5 (Python service running)

---

## Step 5 — Build + run the Python service

After Step 3 (venv active), run all Claude Code prompts P19–P22 to generate the Python files, then:

```bash
cd scraper-service
pip install -r requirements.txt
python main.py
```

Check localhost:8001/health — should return `{"status":"ok"}`.

To run everything at once from the project root:

```bash
npm run start-all
```

---

## Step 6 — Instagram token (optional, needed to post)

Only required when you want to actually publish to Instagram.

1. Go to developers.facebook.com → your app → Add Product → Instagram Graph API
2. Roles → Test Users → add your Instagram account
3. Tools → Graph API Explorer → add permissions: `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`
4. Generate Access Token → log in with your Instagram account
5. Exchange for long-lived token (valid 60 days):
   ```
   GET https://graph.facebook.com/v18.0/oauth/access_token
     ?grant_type=fb_exchange_token
     &client_id=APP_ID
     &client_secret=APP_SECRET
     &fb_exchange_token=SHORT_TOKEN
   ```
6. Get Business Account ID:
   ```
   GET https://graph.facebook.com/v18.0/me?fields=id,name&access_token=LONG_TOKEN
   ```
7. Paste both values into `.env.local` — `INSTAGRAM_ACCESS_TOKEN` and `INSTAGRAM_BUSINESS_ID`
8. Verify: `curl "https://graph.facebook.com/v18.0/me?access_token=YOUR_TOKEN"` should return your account name

---

## Quick start (after all steps done)

```bash
npm run start-all   # Next.js + Python + scheduler + reminders all in one
npm run status      # check which services are online
```
