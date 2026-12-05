// Sends email (sign-in codes, payment notices) through Resend (https://resend.com): set RESEND_API_KEY and MAIL_FROM.
// Without them nothing is sent. In `npm run dev` the message is printed in the terminal instead, so you can sign in locally.
export function createMailer({ apiKey = '', from = '', printWhenOff = false, log = console, fetchImpl = fetch } = {}) {
  const configured = !!(apiKey && from)
  return {
    configured,
    async send({ to, subject, text }) {
      const list = (Array.isArray(to) ? to : [to]).filter(Boolean)
      if (!list.length) return { sent: false }
      if (!configured) {
        if (printWhenOff) log.info(`\n[mail] Not sent (no RESEND_API_KEY). To: ${list.join(', ')}\nSubject: ${subject}\n${text}\n`)
        else log.warn(`[mail] Not sent (no RESEND_API_KEY / MAIL_FROM): "${subject}"`)
        return { sent: false }
      }
      try {
        const res = await fetchImpl('https://api.resend.com/emails', {
          method: 'POST', signal: AbortSignal.timeout(15000),
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from, to: list, subject, text }),
        })
        if (!res.ok) { log.error(`[mail] Resend answered ${res.status}`); return { sent: false } }
        return { sent: true }
      } catch (e) {
        log.error(`[mail] could not reach Resend: ${e.name}`)
        return { sent: false }
      }
    },
  }
}
