// School portals: a school or coaching centre uploads its own logo, name and colours for Learnova.
// Students open the portal's link (…?portal=green-valley) and see that school's branding.
// Whoever creates a portal gets a private edit key to change it later; the Learnova admin key can change any portal.
import { ApiError, hmac, rateLimiter, same, token } from './http.mjs'

const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/
const RESERVED = new Set(['admin', 'api', 'app', 'help', 'login', 'new', 'signin', 'studymate', 'learnova', 'applettek', 'support', 'www'])
const LOGO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/
const COLOR = /^#[0-9a-f]{6}$/i
export const MAX_LOGO_CHARS = 400000 // about 300 KB; the app makes logos smaller before sending

export function createPortals({ store, secret, isAdmin = () => false, now = () => Date.now() }) {
  const perIp = rateLimiter(5, 86400000)
  const show = (p) => ({ slug: p.slug, name: p.name, tagline: p.tagline, logo: p.logo, primary: p.primary, accent: p.accent })

  function fields(body, old = {}) {
    const out = { ...old }
    if ('name' in body || !old.name) {
      const name = String(body.name ?? '').trim().replace(/\s+/g, ' ')
      if (name.length < 2 || name.length > 60) throw new ApiError(400, 'The school name must be 2 to 60 characters.')
      out.name = name
    }
    if ('tagline' in body) out.tagline = String(body.tagline ?? '').trim().replace(/\s+/g, ' ').slice(0, 100)
    if ('logo' in body) {
      const logo = body.logo ?? ''
      if (logo && (typeof logo !== 'string' || logo.length > MAX_LOGO_CHARS || !LOGO.test(logo))) throw new ApiError(400, 'The logo must be a PNG, JPG or WebP picture under 300 KB.')
      out.logo = logo || ''
    }
    for (const key of ['primary', 'accent']) {
      if (key in body) {
        if (!COLOR.test(String(body[key]))) throw new ApiError(400, 'Choose colours with the colour picker.')
        out[key] = String(body[key]).toLowerCase()
      }
    }
    return out
  }

  async function get(slug) {
    const p = SLUG.test(slug) ? await store.get(`portal:${slug}`) : null
    if (!p) throw new ApiError(404, 'This school portal does not exist.')
    return p
  }
  async function create(body, ip) {
    const slug = String(body.slug ?? '').trim().toLowerCase()
    if (!SLUG.test(slug)) throw new ApiError(400, 'The web address name must be 3 to 40 lowercase letters, numbers or dashes, such as green-valley.')
    if (RESERVED.has(slug) || await store.get(`portal:${slug}`)) throw new ApiError(409, 'That web address name is taken. Try another one.')
    if (!perIp(ip, now())) throw new ApiError(429, 'Too many portals were made from this connection today. Try again tomorrow.')
    const editKey = token(18)
    const p = { primary: '#4f46e5', accent: '#7c3aed', tagline: '', logo: '', ...fields(body), slug, key: hmac(secret, `portal:${editKey}`), created: now(), updated: now() }
    await store.put(`portal:${slug}`, p)
    return { portal: show(p), editKey }
  }
  async function update(req, body) {
    const p = await get(String(body.slug ?? ''))
    const own = same(hmac(secret, `portal:${String(body.editKey ?? '')}`), p.key)
    if (!own && !isAdmin(req)) throw new ApiError(403, 'That edit key is not right for this portal.')
    const { slug, editKey, ...changes } = body
    const next = { ...fields(changes, p), slug: p.slug, key: p.key, created: p.created, updated: now() }
    await store.put(`portal:${p.slug}`, next)
    return { portal: show(next) }
  }

  const routes = {
    'GET /portals/get': async ({ query }) => ({ portal: show(await get(String(query.get('slug') ?? ''))) }),
    'POST /portals/create': async ({ body, ip }) => create(body, ip),
    'POST /portals/update': async ({ req, body }) => update(req, body),
  }
  return { routes, get, create, update }
}
