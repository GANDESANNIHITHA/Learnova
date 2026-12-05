// A student's Applettek Pro request and pass, kept in this browser for each Learnova account.
// { request: { id, claim, senderName, reference, email, created, status, note }, pass, until }
import { readJson, write } from './storage.js'

const key = (user) => `studymate.pro.${user}`
export const readPro = (user) => readJson(key(user), null)
export const savePro = (user, pro) => write(key(user), JSON.stringify(pro))
export const proActive = (pro, now = Date.now()) => !!pro?.pass && pro.until > now
export const activePass = (pro) => (proActive(pro) ? pro.pass : null)

// A new payment request with its own id and private claim, so this browser (and nobody else) can ask for its status.
export function newRequest(fields, random = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return { id: `pro-${b64(random(12))}`, claim: b64(random(32)), created: Date.now(), status: 'sending', ...fields }
}

// "One-time payment · Approximately 4 months of access (120 days)": the plan's terms, in months when it is 2 or more.
export function accessTerms(plan) {
  const months = Math.round(plan.days / 30)
  const access = months >= 2 ? `Approximately ${months} months of access (${plan.days} days)` : `${plan.days} days of access`
  return `${plan.oneTime ? 'One-time payment' : 'Payment'} · ${access}`
}
