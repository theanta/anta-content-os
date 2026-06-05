const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const RESET = '\x1b[0m'

async function ping(label, url) {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2000)
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)
    const status = res.ok ? `${GREEN}● ONLINE${RESET}` : `${RED}● ERROR (${res.status})${RESET}`
    console.log(`  ${label.padEnd(20)} ${status}`)
  } catch {
    console.log(`  ${label.padEnd(20)} ${RED}● OFFLINE${RESET}`)
  }
}

console.log('\n[ANTA] Service Status\n')
await ping('Next.js (:3000)', 'http://localhost:3000/api/health-check')
await ping('Python (:8001)', 'http://localhost:8001/health')
console.log()
