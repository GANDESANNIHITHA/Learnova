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
// Times shown to students use the 12-hour clock: '17:00' -> '5:00 PM'. Plans keep 24-hour times inside.
export function clock12(hhmm) {
  if (!/^\d{1,2}:\d\d$/.test(hhmm ?? '')) return hhmm ?? ''
  const [h, m] = hhmm.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 || h === 24 ? 'AM' : 'PM'}`
}
// '17:00' for 90 minutes -> '5:00 – 6:30 PM' (or '11:30 AM – 12:30 PM' across noon).
export function timeRange12(hhmm, minutes) {
  const start = clock12(hhmm), end = clock12(toTime(Math.min(toMinutes(hhmm) + minutes, 24 * 60 - 1)))
  const [s, sp] = start.split(' '), [, ep] = end.split(' ')
  return sp === ep ? `${s} – ${end}` : `${start} – ${end}`
}
// Every half hour of the day on the 12-hour clock (bedtime, wake-up and school times): [['00:00', '12:00 AM'], ...].
export const DAY_TIMES = Array.from({ length: 48 }, (_, i) => toTime(i * 30)).map((t) => [t, clock12(t)])
// Half-hour choices for a study start time, labelled on the 12-hour clock: [['17:00', '5:00 PM'], ...].
export const TIME_CHOICES = Array.from({ length: 38 }, (_, i) => toTime(5 * 60 + i * 30)).map((t) => [t, clock12(t)])
export const pretty = (key) => toDate(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const duration = (min) => [Math.floor(min / 60) && `${Math.floor(min / 60)}h`, min % 60 && `${Math.round(min % 60)}m`].filter(Boolean).join(' ') || '0m'
