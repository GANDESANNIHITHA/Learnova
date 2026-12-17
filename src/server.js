// Calls to the Learnova server for Applettek Pro payments, the admin screen and school portals.
// The server is the same one that runs the tutor: its address is VITE_CHAT_URL without the final /chat.
const CHAT_URL = import.meta.env.VITE_CHAT_URL
export const SERVER = /\/chat$/.test(CHAT_URL ?? '') ? CHAT_URL.replace(/\/chat$/, '') : null

// Payment details shown even before the server answers (it may be waking up), so they are never missing.
export const PRO_DEFAULTS = {
  method: 'Zelle', zelleId: '847-722-4913',
  plan: { id: 'applettek-pro', name: 'Applettek Pro', tagline: 'Full platform access', amount: 15, currency: 'USD', days: 120, oneTime: true,
    features: ['Access to all Applettek Pro modules', '120 days of full access', 'Unlimited AI tutor questions, with no waiting'] },
  steps: [
    "Open your bank's app and send $15.00 USD by Zelle to 847-722-4913.",
    'Copy the confirmation (reference) number your bank shows after the payment.',
    'Enter the name the payment was sent from and that reference below. A screenshot of the payment helps us find it faster.',
    "We check the payment and turn on Applettek Pro, usually within 1 business day. This page shows when it's on.",
  ],
}

async function call(method, path, { body, adminKey, timeout = 75000, raw = false } = {}) {
  if (!SERVER) throw new Error("Learnova's server isn't set up for this website yet.")
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout) // the free server can take up to a minute to wake up
  try {
    const res = await fetch(`${SERVER}${path}`, {
      method, signal: controller.signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(adminKey ? { 'X-Admin-Key': adminKey } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    if (raw && res.ok) return res.text()
    const text = await res.text()
    let data
    try { data = JSON.parse(text) } catch { data = null }
    if (!res.ok) throw Object.assign(new Error(data?.error || `Learnova's server answered with an error (${res.status}).`), { status: res.status, data })
    return data
  } catch (e) {
    if (e.name === 'AbortError') throw new Error("Learnova's server took too long to answer. It may be waking up: try again in a minute.")
    if (e instanceof TypeError) throw new Error("Learnova's server can't be reached right now. Check your connection and try again.")
    throw e
  } finally { clearTimeout(timer) }
}

export const payInfo = () => call('GET', '/pay/info')
export const submitPayment = (request) => call('POST', '/pay/submit', { body: request })
export const paymentStatus = (id, claim) => call('POST', '/pay/status', { body: { id, claim } })

export const adminCheck = (key) => call('GET', '/admin/check', { adminKey: key })
export const adminPayments = (key) => call('GET', '/admin/payments', { adminKey: key })
export const adminDecide = (key, id, approve, note) => call('POST', '/admin/payments/decide', { adminKey: key, body: { id, approve, note } })
export const adminCsv = (key) => call('GET', '/admin/payments.csv', { adminKey: key, raw: true })
export const adminSignups = (key) => call('GET', '/admin/signups', { adminKey: key })
export const adminActivityCsv = (key) => call('GET', '/admin/activity.csv', { adminKey: key, raw: true })

// A new account or a log-in, from signupReport.js. Older saved reports have no kind: they are sign-ups.
export const reportSignup = ({ kind, ...report }) => call('POST', kind === 'login' ? '/activity/login' : '/signups/new', { body: report })

export const getPortal = (slug) => call('GET', `/portals/get?slug=${encodeURIComponent(slug)}`, { timeout: 60000 })
export const createPortal = (portal) => call('POST', '/portals/create', { body: portal })
export const updatePortal = (portal) => call('POST', '/portals/update', { body: portal })
