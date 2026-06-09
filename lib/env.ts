const REQUIRED_ENV_VARS = [
  'GROQ_API_KEY',
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'SCRAPER_SERVICE_URL',
  'SCRAPER_SERVICE_SECRET',
  'INSTAGRAM_ACCESS_TOKEN',
  'INSTAGRAM_BUSINESS_ID',
  'RESEND_API_KEY',
  'SCHEDULER_SECRET',
] as const

export function validateEnv(): void {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key])
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Check your .env.local file.`
    )
  }
}
