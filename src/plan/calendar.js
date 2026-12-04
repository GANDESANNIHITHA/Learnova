// Calendar files (.ics): write reminders out, read trips in. Files stay in the browser.
import { addDays, dateKey, toMinutes, toTime } from './dates.js'

export const KINDS = { learn: 'Study', revise: 'Revise', practice: 'Practice' }
export const sessionTitle = (plan, s) => `${KINDS[s.kind]} ${plan.subject}: ${s.topic}`
const esc = (t) => t.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n')
function fold(line) { // 75 bytes max, without cutting a character in half
  const enc = new TextEncoder()
  let out = '', size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > 74) { out += '\r\n '; size = 1 }
    out += ch; size += n
  }
  return out
}
const stamp = (date, time) => `${date.replaceAll('-', '')}T${time.replace(':', '')}00`
const endTime = (s) => toTime(toMinutes(s.time) + s.minutes)

export function toIcs(plan, reminderMin, now = new Date()) {
  const utc = now.toISOString().replace(/[-:]|\.\d+/g, '')
  const event = (s, cancelled) => [
    'BEGIN:VEVENT', `UID:${s.id}@studymate`, `DTSTAMP:${utc}`, `SEQUENCE:${plan.revision}`,
    `DTSTART:${stamp(s.date, s.time)}`, `DTEND:${stamp(s.date, endTime(s))}`, // floating = your local time
    `SUMMARY:${esc(sessionTitle(plan, s))}`, `DESCRIPTION:${esc(`StudyMate plan for ${plan.subject}. Exam: ${plan.exam}.`)}`,
    cancelled ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED',
    ...(cancelled ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(sessionTitle(plan, s))}`, `TRIGGER:-PT${reminderMin}M`, 'END:VALARM']),
    'END:VEVENT',
  ]
  const exam = ['BEGIN:VEVENT', `UID:${plan.id}-exam@studymate`, `DTSTAMP:${utc}`, `SEQUENCE:${plan.revision}`,
    `DTSTART;VALUE=DATE:${plan.exam.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${addDays(plan.exam, 1).replaceAll('-', '')}`,
    `SUMMARY:${esc(`Exam: ${plan.subject}`)}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Exam tomorrow: ${plan.subject}`)}`, 'TRIGGER:-PT12H', 'END:VALARM', 'END:VEVENT']
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//StudyMate//Study plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...plan.sessions.filter((s) => s.status === 'planned').flatMap((s) => event(s, false)),
    ...plan.cancelled.flatMap((s) => event(s, true)), ...exam, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'
}

export function googleLink(plan, s) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: sessionTitle(plan, s), dates: `${stamp(s.date, s.time)}/${stamp(s.date, endTime(s))}` })
  return `https://calendar.google.com/calendar/render?${q}`
}

/* ---- the daily study reminder ---- */
const DAILY_TITLE = 'Study time (StudyMate)'
const DAILY_TEXT = 'Time to study! Even 20 minutes a day helps you remember more. Open StudyMate to ask the tutor or follow your plan.'
// A reminder every day at `time`, starting `from`, that rings in the student's own calendar app even when StudyMate is closed.
export function dailyIcs(time, from, now = new Date()) {
  const utc = now.toISOString().replace(/[-:]|\.\d+/g, '')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//StudyMate//Daily reminder//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:daily-study@studymate', `DTSTAMP:${utc}`,
    `DTSTART:${stamp(from, time)}`, `DTEND:${stamp(from, toTime(Math.min(toMinutes(time) + 20, 24 * 60 - 1)))}`, 'RRULE:FREQ=DAILY',
    `SUMMARY:${esc(DAILY_TITLE)}`, `DESCRIPTION:${esc(DAILY_TEXT)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(DAILY_TITLE)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'
}
export function googleDailyLink(time, from) {
  const end = toTime(Math.min(toMinutes(time) + 20, 24 * 60 - 1))
  const q = new URLSearchParams({ action: 'TEMPLATE', text: DAILY_TITLE, details: DAILY_TEXT, dates: `${stamp(from, time)}/${stamp(from, end)}`, recur: 'RRULE:FREQ=DAILY' })
  return `https://calendar.google.com/calendar/render?${q}`
}

/* ---- reading a calendar ---- */
const TRIP = /\b(trip|travel|flight|vacation|holiday|leave|tour|wedding|visit|out of (town|office)|ooo|hotel|train to|pilgrimage|camp|conference)\b/i
function moment(value) { // -> { date, min, allDay }
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value)
  if (!m) return null
  const date = `${m[1]}-${m[2]}-${m[3]}`
  if (!m[4]) return { date, min: 0, allDay: true }
  if (m[7]) { const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])); return { date: dateKey(d), min: d.getHours() * 60 + d.getMinutes() } }
  return { date, min: +m[4] * 60 + +m[5] }
}
function addDuration(start, text) {
  const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(text)
  if (!m) return null
  const total = start.min + (+(m[3] || 0)) * 60 + +(m[4] || 0)
  return { date: addDays(start.date, (+(m[1] || 0)) * 7 + +(m[2] || 0) + Math.floor(total / 1440)), min: total % 1440 }
}
const unesc = (t) => t.replace(/\\n/gi, ' ').replace(/\\([\\;,])/g, '$1').trim()

// -> { events: [{ id, from, to, label, pick }], repeating, short }
export function readTrips(text, today, until) {
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('That is not a calendar (.ics) file.')
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)
  const events = []
  let cur = null, depth = 0, repeating = 0, short = 0
  function finish(e) {
    if (e.UID?.endsWith('@studymate') || /^CANCELLED$/i.test(e.STATUS ?? '') || !e.DTSTART) return
    const start = moment(e.DTSTART)
    if (!start || start.date >= until) return
    if (e.RRULE) { repeating++; return }
    let end = e.DTEND ? moment(e.DTEND) : e.DURATION ? addDuration(start, e.DURATION) : null
    if (!end) end = start.allDay ? { date: addDays(start.date, 1), min: 0 } : start
    const lastDay = end.min === 0 && end.date > start.date ? addDays(end.date, -1) : end.date // the end is exclusive
    if (lastDay < today) return
    const label = unesc(e.SUMMARY ?? '') || 'Busy'
    const multi = lastDay > start.date
    const long = !start.allDay && !multi && (end.date > start.date ? 1440 : end.min) - start.min >= 360
    if (!start.allDay && !multi && !long) { short++; return }
    events.push({ id: `${e.UID ?? label}-${start.date}`, from: start.date, to: lastDay, label, pick: multi || long || TRIP.test(label) })
  }
  for (const line of lines) {
    if (/^BEGIN:VEVENT$/i.test(line)) { cur = {}; depth = 0; continue }
    if (!cur) continue
    if (/^END:VEVENT$/i.test(line)) { finish(cur); cur = null; continue }
    if (/^BEGIN:/i.test(line)) { depth++; continue } // skip alarms inside the event
    if (/^END:/i.test(line)) { depth--; continue }
    if (depth) continue
    const m = /^([A-Z-]+)(?:;(?:"[^"]*"|[^":])*)?:(.*)$/i.exec(line)
    if (m) cur[m[1].toUpperCase()] ??= m[2].trim()
  }
  return { events: events.sort((a, b) => a.from.localeCompare(b.from)), repeating, short }
}
