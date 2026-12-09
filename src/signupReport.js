// Tells the Learnova server about each new account, so the admin can count new users and get an email.
// Accounts stay in this browser; only the username, the school portal and a random id are sent, never the password.
// A report waits here until the server takes it, so one made while the free server is asleep or offline is sent later.
import { newSessionId, readJson, write } from './storage.js'

const KEY = 'studymate.signupReports'
const waiting = () => readJson(KEY, [])
let sending = null

export function queueSignup(username, portal = '') {
  write(KEY, JSON.stringify([...waiting(), { id: newSessionId(), username, ...(portal ? { portal } : {}) }].slice(-20)))
}

// send(report) posts one report; it throws with .status when the server refuses it.
export function flushSignups(send) {
  sending ??= (async () => {
    for (const report of waiting()) {
      try { await send(report) } catch (e) {
        if (!(e.status >= 400 && e.status < 500 && e.status !== 429)) break // offline, asleep or busy: try again next time
      } // taken, or refused for good (it can never be read): stop waiting for it
      write(KEY, JSON.stringify(waiting().filter((r) => r.id !== report.id)))
    }
  })().finally(() => { sending = null })
  return sending
}

export const waitingSignups = () => waiting().length
