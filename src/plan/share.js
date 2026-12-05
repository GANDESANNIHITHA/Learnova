// Email and SMS open the student's own app with the plan filled in; StudyMate itself sends nothing.
import { duration, pretty, timeRange12 } from './dates.js'
import { sessionTitle } from './calendar.js'

const line = (plan, s) => `${pretty(s.date)} ${timeRange12(s.time, s.minutes)}, ${duration(s.minutes)}: ${sessionTitle(plan, s)}`
export function planText(plan, today, max = Infinity) {
  const all = plan.sessions.filter((s) => s.status === 'planned' && s.date >= today)
  const shown = all.slice(0, max)
  return [`${plan.subject} study plan. Exam: ${pretty(plan.exam)}.`, '', ...shown.map((s) => line(plan, s)),
    ...(all.length > shown.length ? ['', `...and ${all.length - shown.length} more sessions.`] : [])].join('\n')
}
export function emailLink(plan, today, to = '') {
  const address = encodeURIComponent(to.trim()).replaceAll('%40', '@').replaceAll('%2C', ',')
  const subject = encodeURIComponent(`${plan.subject} study plan`)
  let url = ''
  for (let n = 30; n >= 1; n--) { // mail apps cut off long links
    url = `mailto:${address}?subject=${subject}&body=${encodeURIComponent(planText(plan, today, n).replaceAll('\n', '\r\n'))}`
    if (url.length < 1900) break
  }
  return url
}
export const smsLink = (plan, today, to = '') => `sms:${to.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(planText(plan, today, 5))}`
