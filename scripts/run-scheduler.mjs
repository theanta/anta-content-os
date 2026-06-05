const SECRET = process.env.SCHEDULER_SECRET
const INTERVAL = 5 * 60 * 1000

async function tick() {
  const now = new Date().toISOString()
  try {
    const res = await fetch('http://localhost:3000/api/scheduler', {
      headers: { 'x-scheduler-secret': SECRET },
    })
    const data = await res.json()
    console.log(`[${now}] Scheduler: processed=${data.processed} succeeded=${data.succeeded} failed=${data.failed}`)
  } catch {
    console.warn(`[${now}] Scheduler: Next.js not reachable, skipping tick`)
  }
}

console.log('[Scheduler] Starting — checking every 5 minutes')
tick()
setInterval(tick, INTERVAL)
