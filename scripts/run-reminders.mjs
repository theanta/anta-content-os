const INTERVAL = 60 * 60 * 1000

async function tick() {
  const now = new Date().toISOString()
  try {
    const res = await fetch('http://localhost:3000/api/send-reminders')
    const data = await res.json()
    console.log(`[${now}] Reminders: sent=${data.sent}`)
  } catch {
    console.warn(`[${now}] Reminders: Next.js not reachable, skipping tick`)
  }
}

console.log('[Reminders] Starting — checking every 60 minutes')
tick()
setInterval(tick, INTERVAL)
