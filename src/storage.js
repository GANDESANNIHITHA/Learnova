// Browser storage can be blocked or full, so every access is guarded.
const memory = new Map()
export function read(key) {
  if (memory.has(key)) return memory.get(key)
  try { return localStorage.getItem(key) } catch { return null }
}
export function write(key, value) {
  try { localStorage.setItem(key, value); memory.delete(key); return true }
  catch { memory.set(key, value); return false }
}
export function readJson(key, fallback) {
  try { return JSON.parse(read(key)) ?? fallback } catch { return fallback }
}
export function newSessionId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
