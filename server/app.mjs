// The Learnova server: the AI tutor, Applettek Pro payments by Zelle with admin approval, and school portals.
// Used by server/index.mjs (Render) and by `npm run dev` (mounted at /api). Settings come from environment variables:
//   GEMINI_API_KEY            the tutor's Gemini key (see tutor.mjs for the other tutor settings)
//   ALLOWED_ORIGINS           websites that may use the server, comma-separated
//   APP_URL                   the website students use, for emails
//   ADMIN_KEY                 the password for the admin screen (approving payments); 12 or more characters
//   AUTH_SECRET               a long random value that signs Pro passes (made from GEMINI_API_KEY if not set)
//   DATABASE_URL              PostgreSQL (e.g. Neon), so payments and portals are kept permanently
//   ZELLE_ID, PRO_PRICE_USD, PRO_DAYS                the Zelle recipient and the Applettek Pro plan (847-722-4913, 15, 120)
//   RESEND_API_KEY, MAIL_FROM, ADMIN_EMAILS          optional: email the admins about new payments and new sign-ups, and students about decisions
//   GEMINI_IMAGE_MODEL, IMAGES_PER_DAY, IMAGES_PER_DAY_PRO, IMAGES_DAY_MAX   Study tools › Pictures (gemini-3.1-flash-lite-image, 5, 20, 150)
//   PICTURE_ENGINE            auto (default): the image model with billing on the key, else free drawings (SVG) by the text model;
//                             paint: the image model only; draw: free drawings only
import { createPayments, defaultPlan } from './payments.mjs'
import { createSignups } from './signups.mjs'
import { createActivity } from './activity.mjs'
import { createPortals } from './portals.mjs'
import { createStore } from './store.mjs'
import { createMailer } from './mail.mjs'
import { createTutor, freePlan } from './tutor.mjs'
import { ApiError, emailList, hmac, readJson, same } from './http.mjs'

// A whole number from a setting (0 is allowed, e.g. to switch pictures off), or undefined for the default.
const count = (v) => (v === undefined || v === '' || !Number.isInteger(Number(v)) || Number(v) < 0 ? undefined : Number(v))
const DEFAULT_ORIGINS = 'https://gandesannihitha.github.io,https://studymate-ui-live.onrender.com'
const BIG_BODY = new Set(['/portals/create', '/portals/update', '/pay/submit']) // these can carry a logo or a screenshot

export async function createApp(env = process.env, overrides = {}) {
  const log = overrides.log ?? console
  const origins = new Set((env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map((o) => o.trim()).filter(Boolean))
  const allowOrigin = overrides.allowOrigin ?? ((o) => origins.has(o))
  const appUrl = (env.APP_URL || 'https://studymate-ui-live.onrender.com/').replace(/\/?$/, '/')
  const store = overrides.store ?? await createStore({ databaseUrl: env.DATABASE_URL, file: overrides.dataFile })
  const mailer = overrides.mailer ?? createMailer({ apiKey: env.RESEND_API_KEY, from: env.MAIL_FROM, printWhenOff: !!overrides.devCodes, log })
  const secret = env.AUTH_SECRET || hmac('studymate-auth', env.GEMINI_API_KEY || 'local-dev')
  const adminKey = String(env.ADMIN_KEY ?? '').trim()
  const isAdmin = (req) => adminKey.length >= 12 && same(String(req.headers['x-admin-key'] ?? ''), adminKey)
  const now = overrides.now

  const payments = createPayments({ store, mailer, secret, adminKey, adminEmails: emailList(env.ADMIN_EMAILS), zelleId: env.ZELLE_ID || '847-722-4913', plan: defaultPlan(env), appUrl, now })
  const portals = createPortals({ store, secret, isAdmin, now })
  const signups = createSignups({ store, mailer, requireAdmin: payments.requireAdmin, adminEmails: emailList(env.ADMIN_EMAILS), appUrl, log, now })
  const activity = createActivity({ store, requireAdmin: payments.requireAdmin, log, now })
  const tutor = createTutor({
    apiKey: env.GEMINI_API_KEY?.trim(), model: env.GEMINI_MODEL || undefined, backupModel: env.GEMINI_BACKUP_MODEL || undefined, baseUrl: env.GEMINI_BASE_URL || undefined,
    perMinute: Number(env.PER_MINUTE) || undefined, perDay: Number(env.PER_DAY) || undefined, ...freePlan(env),
    // Study tools › Pictures: the image model and how many pictures a day (each costs about 3-4 US cents).
    imageModel: env.GEMINI_IMAGE_MODEL || undefined, pictureEngine: ['auto', 'paint', 'draw'].includes(env.PICTURE_ENGINE) ? env.PICTURE_ENGINE : undefined, imagesPerDay: count(env.IMAGES_PER_DAY), imagesPerDayPro: count(env.IMAGES_PER_DAY_PRO), imagesDayMax: count(env.IMAGES_DAY_MAX),
    trustProxy: env.TRUST_PROXY === '1', allowOrigin, log,
    // A valid Applettek Pro pass, sent with the question, means no free-question limit.
    accountOf: async (req, body) => { const pro = payments.passes.check(body?.pro); return pro && { email: `pro-${pro.id}`, premium: true } },
    onQuestion: activity.recordQuestion, // each question goes into the admin's student-activity CSV
    ...overrides.tutor,
  })
  const routes = { ...payments.routes, ...portals.routes, ...signups.routes, ...activity.routes }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://studymate.local'), path = url.pathname
    if (path === '/chat') return tutor(req, res)
    const origin = req.headers.origin, allowed = !origin || allowOrigin(origin)
    const cors = origin && allowed ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type, x-admin-key', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '600' } : {}
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...cors }
    const json = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers }); res.end(JSON.stringify(body)) }
    try {
      if (path === '/health') return json(200, { ok: true, key: !!env.GEMINI_API_KEY, storage: store.kind, permanent: store.permanent, admin: adminKey.length >= 12 })
      if (!allowed) throw new ApiError(403, 'This website is not allowed to use Learnova.')
      if (req.method === 'OPTIONS') { res.writeHead(204, headers); return res.end() }
      const route = routes[`${req.method} ${path}`]
      if (!route) throw new ApiError(404, 'Not found.')
      if (req.method === 'POST' && !/^application\/json\b/i.test(req.headers['content-type'] ?? '')) throw new ApiError(415, 'Send JSON.')
      const body = req.method === 'POST' ? await readJson(req, BIG_BODY.has(path) ? 800 * 1024 : 32 * 1024) : {}
      const forwarded = env.TRUST_PROXY === '1' && String(req.headers['cf-connecting-ip'] ?? req.headers['x-forwarded-for'] ?? '').split(',')[0].trim()
      const out = await route({ req, body, query: url.searchParams, ip: forwarded || req.socket.remoteAddress })
      if (typeof out?.csv === 'string') {
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${out.filename ?? 'learnova-payments.csv'}"`, ...headers })
        return res.end(`﻿${out.csv}`) // the mark lets Excel read it as UTF-8
      }
      json(200, out)
    } catch (e) {
      if (!(e instanceof ApiError)) log.error('[app]', e)
      json(e.status ?? 500, { error: e instanceof ApiError ? e.message : 'Something went wrong. Please try again.', ...(e instanceof ApiError ? e.extra : {}) })
    }
  }
  return Object.assign(handle, { store, mailer, payments, portals, signups, activity })
}
