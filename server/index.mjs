// Runs the tutor on its own, for hosting. Settings come from environment variables:
// GEMINI_API_KEY (required), GEMINI_MODEL, GEMINI_BACKUP_MODEL, ALLOWED_ORIGINS (comma-separated websites), PER_MINUTE, PER_DAY,
// FREE_QUESTIONS (free plan, default 40; 0 = unlimited), FREE_WAIT_HOURS (default 7), TRUST_PROXY=1, PORT.
import { createServer } from 'node:http'
import { createTutor, freePlan } from './tutor.mjs'

const e = process.env
const origins = new Set((e.ALLOWED_ORIGINS || 'https://gandesannihitha.github.io,https://studymate-ui-live.onrender.com').split(',').map((o) => o.trim()))
const tutor = createTutor({
  apiKey: e.GEMINI_API_KEY?.trim(), model: e.GEMINI_MODEL || undefined, backupModel: e.GEMINI_BACKUP_MODEL || undefined, baseUrl: e.GEMINI_BASE_URL || undefined,
  perMinute: Number(e.PER_MINUTE) || undefined, perDay: Number(e.PER_DAY) || undefined, ...freePlan(e),
  trustProxy: e.TRUST_PROXY === '1', allowOrigin: (o) => origins.has(o),
})
const port = Number(e.PORT) || 8787
createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/chat') return tutor(req, res)
  res.writeHead(path === '/health' ? 200 : 404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(path === '/health' ? { ok: true, key: !!e.GEMINI_API_KEY } : { error: 'Not found' }))
}).listen(port, () => console.log(`Tutor listening on port ${port}${e.GEMINI_API_KEY ? '' : ' (GEMINI_API_KEY is not set)'}`))
