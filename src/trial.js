// The free trial: one week of full access, from the moment the student clicks "Start my 7-day free trial".
// Before they start it (and with no Applettek Pro), the app opens on the payment page; after it ends, Pro is needed.
// The start is kept in this browser for each account. The tutor keeps its own start for this browser and the
// earlier of the two counts, so making a new account on the same browser doesn't start a new trial.
import { read, write } from './storage.js'

export const TRIAL_DAYS = 7
const DAY_MS = 86400000
const key = (user) => `studymate.trial.${user}`

// When this student's trial started (ms), or null if it hasn't been started. `serverStart`: the tutor's start for
// this browser; if it is earlier (another account here already used a trial), it counts instead.
export function trialStart(user, now = Date.now(), serverStart = null) {
  const saved = Number(read(key(user))) || 0
  let start = saved > 0 && saved <= now ? saved : null
  const server = Number(serverStart) || 0
  if (server > 0 && server <= now && (start === null || server < start)) start = server
  if (start !== null && start !== saved) write(key(user), String(start))
  return start
}

// The student clicked "Start my 7-day free trial". Starting again doesn't move an earlier start.
export function startTrial(user, now = Date.now()) {
  const saved = trialStart(user, now)
  if (saved !== null) return saved
  write(key(user), String(now))
  return now
}

// { started, active, ended, locked, endsAt, daysLeft }. `locked`: the app shows only the payment page
// (the trial isn't started yet, or it is over) because the student has no Pro.
export function trialInfo(start, now = Date.now(), isPro = false, days = TRIAL_DAYS) {
  if (start == null) return { days, started: false, active: false, ended: false, locked: !isPro, endsAt: null, daysLeft: days, pro: isPro }
  const endsAt = start + days * DAY_MS
  const active = now < endsAt
  return { days, started: true, active, ended: !active && !isPro, locked: !active && !isPro, endsAt, daysLeft: active ? Math.ceil((endsAt - now) / DAY_MS) : 0, pro: isPro }
}

const longDate = (ms) => new Date(ms).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

// The words for the payment page.
export function trialText(t) {
  if (t.pro) return { title: 'Applettek Pro is on', detail: t.active ? `Your free trial would have ended on ${longDate(t.endsAt)}.` : 'Pro keeps everything open, with no trial needed.' }
  if (!t.started) return {
    title: `Try Learnova free for ${t.days} days`,
    detail: `Click the button to start your free trial: full access to everything for ${t.days} days, with no payment. After that, Applettek Pro is needed to keep using Learnova.`,
  }
  if (t.active) return {
    title: `Free trial active · ${t.daysLeft} day${t.daysLeft > 1 ? 's' : ''} left`,
    detail: `Your ${t.days}-day free trial ends on ${longDate(t.endsAt)}. After that, Applettek Pro is needed to keep using Learnova.`,
  }
  return { title: 'Your free trial has ended', detail: `Your ${t.days}-day free trial ended on ${longDate(t.endsAt)}. Pay for Applettek Pro below to keep using Learnova.` }
}
