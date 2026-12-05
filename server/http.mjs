// Small helpers shared by the server's routes.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export class ApiError extends Error { constructor(status, message, extra) { super(message); this.status = status; this.extra = extra } }

export function readJson(req, max = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0
    const parts = []
    req.on('data', (c) => {
      size += c.length
      if (size > max) { reject(new ApiError(413, 'That is too big to send.')); req.destroy(); return }
      parts.push(c)
    })
    req.on('end', () => {
      if (!parts.length) return resolve({})
      try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))) } catch { reject(new ApiError(400, 'The request could not be read.')) }
    })
    req.on('error', reject)
  })
}

export const bearer = (req) => /^Bearer ([\w-]{20,200})$/.exec(req.headers.authorization ?? '')?.[1] ?? null
export const token = (bytes = 32) => randomBytes(bytes).toString('base64url')
export const hmac = (secret, value) => createHmac('sha256', secret).update(String(value)).digest('base64url')
export const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

const EMAIL = /^[^\s@<>()[\],;:"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/
export function cleanEmail(value) {
  const email = String(value ?? '').trim().toLowerCase()
  if (email.length > 254 || !EMAIL.test(email)) throw new ApiError(400, 'Enter a valid email address.')
  return email
}
export const emailList = (text) => String(text ?? '').split(',').map((e) => e.trim().toLowerCase()).filter((e) => EMAIL.test(e))

// Counts attempts per key in a sliding window, e.g. sign-in codes per email per hour.
export function rateLimiter(max, windowMs) {
  const hits = new Map()
  return (key, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
    if (recent.length >= max) return false
    recent.push(now); hits.set(key, recent)
    if (hits.size > 10000) hits.delete(hits.keys().next().value)
    return true
  }
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
