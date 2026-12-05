import { useEffect, useRef, useState } from 'react'
import { PRO_DEFAULTS, payInfo, paymentStatus, submitPayment } from './server.js'
import { accessTerms, newRequest, proActive, readPro, savePro } from './pro.js'
import { pictureDataUrl } from './attachments.js'
import { TRIAL_DAYS, trialText } from './trial.js'

const money = (amount, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: amount % 1 ? 2 : 0 }).format(amount)
const when = (ms) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const dateOnly = (ms) => new Date(ms).toLocaleDateString(undefined, { dateStyle: 'long' })

// The Applettek Pro page: the plan, how to pay by Zelle, and the form to send the payment for verification.
// After sending, it shows "Pending verification" and checks back until an admin approves or rejects it.
// `trial`: the student's free trial (trial.js), shown at the top: not started yet (with the button that starts it),
// active with the days left, or ended. `onStartTrial`: called when the student clicks "Start my 7-day free trial".
export default function ProPage({ user, onChange, trial, onStartTrial }) {
  const [info, setInfo] = useState(PRO_DEFAULTS)
  const [pro, setProState] = useState(() => readPro(user))
  const [form, setForm] = useState({ senderName: '', reference: '', email: '' })
  const [proof, setProof] = useState(null) // { name, url }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const checking = useRef(false)
  const { plan, zelleId } = info
  const active = proActive(pro)
  const request = pro?.request

  const setPro = (next) => { setProState(next); savePro(user, next); onChange?.(next) }
  useEffect(() => { payInfo().then((i) => i?.zelleId && setInfo(i)).catch(() => { /* the details above are shown anyway */ }) }, [])

  // Asks the server how the request is doing. If the server lost it (it restarted), it is sent again from this browser.
  async function refresh(current = readPro(user)) {
    const req = current?.request
    if (!req || checking.current || ['approved', 'rejected'].includes(req.status)) return
    checking.current = true
    try {
      let p
      try { p = (await paymentStatus(req.id, req.claim)).payment }
      catch (e) { if (e.data?.unknown) p = (await submitPayment(sendable(req))).payment; else throw e }
      const next = { ...current, request: { ...req, status: p.status, note: p.note ?? '', proof: undefined } }
      if (p.status === 'approved' && p.pass) Object.assign(next, { pass: p.pass, until: p.planUntil })
      setPro(next)
    } catch (e) { setError(e.message) }
    finally { checking.current = false }
  }
  useEffect(() => {
    if (!request || active || request.status === 'rejected') return
    refresh()
    const t = setInterval(() => { if (!document.hidden) refresh() }, 60000)
    return () => clearInterval(t)
  }, [request?.id, request?.status])

  const sendable = (r) => ({ id: r.id, claim: r.claim, senderName: r.senderName, reference: r.reference, email: r.email, student: user, ...(r.proof ? { proof: r.proof } : {}) })
  async function submit(e) {
    e.preventDefault()
    setError('')
    const senderName = form.senderName.trim(), reference = form.reference.trim()
    if (senderName.length < 2) return setError('Enter the name used for the Zelle payment.')
    if (!/^[\w .#/:-]{4,60}$/.test(reference)) return setError('Enter the Zelle reference (confirmation) number: 4 to 60 letters or numbers.')
    const req = newRequest({ senderName, reference, email: form.email.trim(), proof: proof?.url })
    setPro({ ...pro, request: req }) // kept first, so nothing is lost if the connection drops
    setBusy(true)
    try {
      const p = (await submitPayment(sendable(req))).payment
      setPro({ ...pro, request: { ...req, status: p.status, proof: undefined } })
      setForm({ senderName: '', reference: '', email: '' }); setProof(null)
    } catch (err) {
      setError(err.message)
      setPro(pro ?? null) // not sent: show the form again with what was typed
    } finally { setBusy(false) }
  }
  async function addProof(file) {
    if (!file) return
    setError('')
    try { setProof({ name: file.name, url: await pictureDataUrl(file, { side: 1400, maxChars: 650000 }) }) } catch (err) { setError(err.message) }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(zelleId); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setError(`Copy didn't work here. The Zelle ID is ${zelleId}.`) }
  }

  const t = trial && trialText({ ...trial, pro: trial.pro || active })
  return (
    <div className="pro-page">
      {t && (
        <section className={`pro-trial ${active || trial.pro ? 'pro' : !trial.started ? 'start' : trial.active ? 'active' : 'ended'}`} role={trial.ended && !active ? 'alert' : 'status'}>
          <span className="pro-trial-icon" aria-hidden="true">{active || trial.pro ? '★' : !trial.started || trial.active ? '🎁' : '⏰'}</span>
          <div>
            <p className="pro-trial-title">{t.title}</p>
            <p className="small">{t.detail}</p>
            {!trial.started && !(active || trial.pro) && onStartTrial && (
              <button type="button" className="primary pro-trial-start" onClick={onStartTrial}>Start my {trial.days}-day free trial</button>
            )}
            {trial.active && !(active || trial.pro) && (
              <div className="pro-trial-bar" role="progressbar" aria-label="Free trial days left" aria-valuenow={trial.daysLeft} aria-valuemin={0} aria-valuemax={trial.days}>
                <span style={{ width: `${(trial.daysLeft / trial.days) * 100}%` }} />
              </div>
            )}
          </div>
        </section>
      )}
      <section className="pro-plan">
        <div className="pro-plan-head">
          <div><p className="pro-name">{plan.name}</p><p className="pro-tagline">{plan.tagline}</p></div>
          <span className="pro-icon" aria-hidden="true">💳</span>
        </div>
        <p className="pro-price"><strong>{money(plan.amount, plan.currency)}</strong> <span>{plan.currency}</span></p>
        <p className="pro-terms">{accessTerms(plan)}</p>
        <p className="pro-trial-note">🎁 Free trial: {TRIAL_DAYS} days (1 week) of full access, from the day you click "Start my free trial". After that, Applettek Pro is needed.</p>
        <ul className="pro-features">
          {plan.features.map((f, i) => <li key={f}><span aria-hidden="true">{['🛡️', '🕒', '✨'][i] ?? '✓'}</span>{f}</li>)}
        </ul>
      </section>

      {active ? (
        <section className="pro-card pro-done" role="status">
          <h2>🎉 {plan.name} is on</h2>
          <p>You have full access until <strong>{dateOnly(pro.until)}</strong>, including unlimited AI tutor questions with no waiting.</p>
          {request && <p className="small">Zelle reference {request.reference} · approved</p>}
        </section>
      ) : request && request.status !== 'rejected' ? (
        <section className="pro-card" role="status">
          <span className="pill pending">⏳ Pending verification</span>
          <h2>Payment sent for verification</h2>
          <p>We'll check your Zelle payment and turn on {plan.name}, usually within 1 business day. You can close this page: it updates by itself when you come back.</p>
          <dl className="pro-details">
            <dt>Name on Zelle</dt><dd>{request.senderName}</dd>
            <dt>Zelle reference</dt><dd>{request.reference}</dd>
            <dt>Sent</dt><dd>{when(request.created)}</dd>
          </dl>
          <button type="button" onClick={() => refresh()}>Check status now</button>
        </section>
      ) : (
        <form className="pro-card" onSubmit={submit}>
          {request?.status === 'rejected' && (
            <p className="form-error" role="alert">We couldn't confirm your last payment (reference {request.reference}). {request.note ? `Reason: ${request.note}` : ''} Check the details and send them again.</p>
          )}
          <h2>Pay using Zelle</h2>
          <p className="pro-lead">Send {money(plan.amount, plan.currency)} {plan.currency} using Zelle to the recipient below. After payment, submit your transaction reference for manual verification.</p>
          <div className="zelle-box">
            <div><span className="zelle-label">Zelle recipient ID</span><strong className="zelle-id">{zelleId}</strong></div>
            <button type="button" className="icon copy" aria-label={`Copy the Zelle ID ${zelleId}`} title="Copy" onClick={copy}>{copied ? '✓' : '⧉'}</button>
          </div>
          {copied && <p className="small" role="status">Zelle ID copied.</p>}
          <ol className="pro-steps">{info.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <label>Sender Name
            <input required value={form.senderName} onChange={(e) => setForm({ ...form, senderName: e.target.value })} placeholder="Name used for Zelle payment" autoComplete="name" />
          </label>
          <label>Payment Reference / Confirmation ID
            <input required value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Enter your Zelle transaction reference" />
          </label>
          <label>Email (optional, to hear when Pro is on)
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" />
          </label>
          <div className="proof">
            <span className="proof-label">Payment screenshot (optional)</span>
            {proof ? (
              <div className="proof-preview"><img src={proof.url} alt="Your payment screenshot" /><span>{proof.name}</span>
                <button type="button" onClick={() => setProof(null)} aria-label="Remove the screenshot">✕</button></div>
            ) : (
              <label className="proof-drop">
                <input type="file" accept="image/png,image/jpeg,image/webp,image/heic,.heic" onChange={(e) => { addProof(e.target.files[0]); e.target.value = '' }} />
                📎 Upload a screenshot of the Zelle payment
              </label>
            )}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary pro-submit" disabled={busy}>{busy ? 'Sending… (the server may take a minute to wake up)' : '➤ Submit Payment for Verification'}</button>
          <p className="pro-fine">Pro access will be activated after the admin verifies your payment. Submitting this form does not activate Pro automatically. Learnova never asks for your bank login or card details.</p>
        </form>
      )}
      {error && (active || (request && request.status !== 'rejected')) && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}
