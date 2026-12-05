// School portals in the browser: which portal this visitor uses (from the ?portal= link), and its branding.
import { readJson, write } from './storage.js'

const CHOSEN = 'studymate.portal', MINE = 'studymate.myPortals'
const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/
const COLOR = /^#[0-9a-f]{6}$/i

// The portal named in the address (?portal=green-valley), else the one this browser used last.
export function chosenSlug(search = globalThis.location?.search ?? '') {
  const fromLink = new URLSearchParams(search).get('portal')?.trim().toLowerCase()
  if (fromLink && SLUG.test(fromLink)) return fromLink
  const saved = readJson(CHOSEN, null)
  return saved?.slug && SLUG.test(saved.slug) ? saved.slug : null
}
export const savedPortal = () => readJson(CHOSEN, null)
export const rememberPortal = (portal) => write(CHOSEN, JSON.stringify(portal))
export const forgetPortal = () => write(CHOSEN, 'null')

// Portals made in this browser, with their private edit keys.
export const myPortals = () => readJson(MINE, [])
export const keepMyPortal = (slug, editKey) => write(MINE, JSON.stringify([{ slug, editKey }, ...myPortals().filter((p) => p.slug !== slug)].slice(0, 10)))

export const portalLink = (slug, loc = globalThis.location) => `${loc.origin}${loc.pathname}?portal=${encodeURIComponent(slug)}`

// Mixes a colour with white, for soft backgrounds (amount 0..1 of white).
export function tint(hex, amount) {
  const n = parseInt(hex.slice(1), 16), mix = (c) => Math.round(c + (255 - c) * amount)
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, '0')).join('')}`
}
// The page colours for a portal (or StudyMate's own when there is none).
export function portalColors(portal) {
  const primary = COLOR.test(portal?.primary ?? '') ? portal.primary : '#3450d8'
  const accent = COLOR.test(portal?.accent ?? '') ? portal.accent : '#5b3fd1'
  return { '--brand': primary, '--brand-2': accent, '--brand-soft': tint(primary, 0.9) }
}
export function applyPortal(portal, root = globalThis.document?.documentElement) {
  if (!root) return
  for (const [k, v] of Object.entries(portalColors(portal))) root.style.setProperty(k, v)
}
