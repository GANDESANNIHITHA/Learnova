// All dates are local 'YYYY-MM-DD' strings. Noon avoids daylight-saving surprises.
import { dateKey } from '../storage.js'
export { dateKey }
export const toDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (key, n) => { const d = toDate(key); d.setDate(d.getDate() + n); return dateKey(d) }
export const weekday = (key) => toDate(key).getDay()
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000)
export function addMonths(key, n) {
  const d = toDate(key), day = d.getDate()
  d.setDate(1); d.setMonth(d.getMonth() + n)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return dateKey(d)
}
export function eachDay(from, to) { // from inclusive, to exclusive
  const out = []
  for (let d = from; d < to; d = addDays(d, 1)) out.push(d)
  return out
}
export const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
export const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const pretty = (key) => toDate(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const duration = (min) => [Math.floor(min / 60) && `${Math.floor(min / 60)}h`, min % 60 && `${Math.round(min % 60)}m`].filter(Boolean).join(' ') || '0m'
