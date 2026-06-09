export async function register() {
  // Only validate on the Node.js runtime (not Edge), at server startup
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { validateEnv } = await import('@/lib/env')
    validateEnv()
  }
}
