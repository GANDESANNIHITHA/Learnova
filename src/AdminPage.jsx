import { useEffect, useState } from 'react'
import { adminActivityCsv, adminCheck, adminCsv, adminDecide, adminPayments, adminSignups } from './server.js'

const KEY = 'studymate.adminKey'
const when = (ms) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
const readKey = () => { try { return sessionStorage.getItem(KEY) || '' } catch { return '' } }

// For Learnova admins: check Zelle payments in the bank, then approve or reject them here.
// The admin key is the server's ADMIN_KEY. It is kept only until this browser tab is closed.
export default function AdminPage() {
  const [key, setKey] = useState(readKey)
  const [typed, setTyped] = useState('')
  const [server, setServer] = useState(null)
  const [list, setList] = useState([])
  const [signups, setSignups] = useState(null)
  const [showUsers, setShowUsers] = useState(false)
  const [filter, setFilter] = useState('pending')
  const [notes, setNotes] = useState({})
  const [open, setOpen] = useState(null)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')

  async function load(k = key) {
    setBusy('load'); setMessage('')
    try {
      const [s, p, u] = await Promise.all([adminCheck(k), adminPayments(k), adminSignups(k).catch(() => null)])
      setServer(s); setList(p.payments); setSignups(u); setKey(k)
      try { sessionStorage.setItem(KEY, k) } catch { /* fine */ }
    } catch (e) {
      setMessage(e.message)
      if (e.status === 401 || e.status === 429) { setKey(''); try { sessionStorage.removeItem(KEY) } catch { /* fine */ } }
    } finally { setBusy('') }
  }
  useEffect(() => { if (key) load(key) }, [])

  async function decide(p, approve) {
    const note = (notes[p.id] ?? '').trim()
    if (!approve && !note) return setMessage('Write why the payment is rejected, so the student knows what to do.')
    if (approve && !window.confirm(`Approve ${money(p.amount)} from ${p.senderName} (reference ${p.reference})? Only approve after you find this payment in the bank.`)) return
    setBusy(p.id); setMessage('')
    try {
      const done = (await adminDecide(key, p.id, approve, note)).payment
      setList((l) => l.map((x) => (x.id === p.id ? done : x)))
      setMessage(approve ? `Approved: ${p.senderName} now has Pro until ${new Date(done.planUntil).toLocaleDateString()}.` : `Rejected: ${p.senderName} will see your reason.`)
    } catch (e) { setMessage(e.message) } finally { setBusy('') }
  }
  // Each download is made by the server at that moment, so it always has the latest payments or activity.
  async function download(get = adminCsv, name = 'learnova-payments.csv') {
    try {
      const url = URL.createObjectURL(new Blob([await get(key)], { type: 'text/csv' }))
      Object.assign(document.createElement('a'), { href: url, download: name }).click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) { setMessage(e.message) }
  }

  if (!key) {
    return (
      <form className="admin-page admin-login" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) load(typed.trim()) }}>
        <h2>Admin: payments</h2>
        <p className="hint">Enter the admin key (the server's ADMIN_KEY setting on Render) to check and approve Zelle payments.</p>
        <label>Admin key<input type="password" required autoComplete="current-password" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        {message && <p className="form-error" role="alert">{message}</p>}
        <button className="primary" disabled={busy === 'load'}>{busy === 'load' ? 'Checking… (the server may take a minute to wake up)' : 'Open admin'}</button>
      </form>
    )
  }

  const counts = { pending: 0, approved: 0, rejected: 0 }
  list.forEach((p) => { counts[p.status] = (counts[p.status] ?? 0) + 1 })
  const shown = filter === 'all' ? list : list.filter((p) => p.status === filter)
  return (
    <div className="admin-page">
      <div className="admin-head">
        <h2>Admin: payments</h2>
        <span className="actions">
          <button type="button" onClick={() => load()} disabled={busy === 'load'}>{busy === 'load' ? 'Loading…' : 'Refresh'}</button>
          <button type="button" onClick={() => download()}>Download for the tracking sheet (CSV)</button>
          <button type="button" className="link" onClick={() => { setKey(''); setList([]); try { sessionStorage.removeItem(KEY) } catch { /* fine */ } }}>Lock</button>
        </span>
      </div>
      {server && !server.permanent && (
        <p className="banner warn-banner">⚠️ Payments and new-user counts are kept in the server's memory only, so they are lost when the free Render server restarts or sleeps. Add a DATABASE_URL (a free PostgreSQL database, for example from Neon) to the server's settings to keep them.</p>
      )}
      {signups && (
        <section className="admin-users" aria-label="New users">
          <h3>New users</h3>
          <div className="admin-stats">
            {[['Last 24 hours', signups.last24h], ['Last 7 days', signups.last7d], ['Last 30 days', signups.last30d], ['All time', signups.total]].map(([label, n]) => (
              <div key={label} className="stat"><strong>{n}</strong><span>{label}</span></div>
            ))}
          </div>
          <p className="hint small">
            {signups.email ? 'You get an email for each new account.' : 'Email alerts are off: add RESEND_API_KEY, MAIL_FROM and ADMIN_EMAILS to the server\'s settings on Render.'}
            {' '}Counted from when sign-up reporting was added; one person who signs up on two devices counts twice.
          </p>
          <div>
            <button type="button" onClick={() => download(adminActivityCsv, 'learnova-student-activity.csv')}>Download student activity (CSV)</button>
            <p className="hint small">Every sign-up, log-in and question to the tutor, with username and time (UTC), up to the moment you download.</p>
          </div>
          {signups.recent.length > 0 && (
            <>
              <button type="button" className="link" onClick={() => setShowUsers(!showUsers)}>{showUsers ? 'Hide latest sign-ups' : `Show latest sign-ups (${signups.recent.length})`}</button>
              {showUsers && (
                <ul className="admin-signups">
                  {signups.recent.map((s) => <li key={s.id}><strong>{s.username}</strong>{s.portal ? ` · ${s.portal}` : ''} <span className="hint small">{when(s.created)}</span></li>)}
                </ul>
              )}
            </>
          )}
        </section>
      )}
      <div className="plan-tabs" role="tablist">
        {[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={filter === id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>
            {label}{id !== 'all' ? ` (${counts[id] ?? 0})` : ` (${list.length})`}
          </button>
        ))}
      </div>
      {message && <p className="banner" role="status">{message}</p>}
      {!shown.length && <p className="hint">{filter === 'pending' ? 'No payments are waiting to be checked.' : 'Nothing here yet.'}</p>}
      <ul className="admin-list">
        {shown.map((p) => (
          <li key={p.id} className={`admin-item ${p.status}`}>
            <div className="admin-item-head">
              <strong>{p.senderName}</strong> <span className={`pill ${p.status}`}>{p.status}</span>
              <span className="admin-amount">{money(p.amount)}</span>
            </div>
            <dl className="pro-details">
              <dt>Zelle reference</dt><dd>{p.reference}</dd>
              <dt>Student</dt><dd>{p.student || '-'}{p.email ? ` · ${p.email}` : ''}</dd>
              <dt>Submitted</dt><dd>{when(p.created)}</dd>
              {p.decidedAt && <><dt>Decided</dt><dd>{when(p.decidedAt)}{p.planUntil ? ` · Pro until ${new Date(p.planUntil).toLocaleDateString()}` : ''}</dd></>}
              {p.note && <><dt>Note</dt><dd>{p.note}</dd></>}
            </dl>
            {p.proof && (
              <div>
                <button type="button" className="link" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? 'Hide screenshot' : 'Show payment screenshot'}</button>
                {open === p.id && <img className="admin-proof" src={p.proof} alt={`Payment screenshot from ${p.senderName}`} />}
              </div>
            )}
            {p.status === 'pending' && (
              <div className="admin-decide">
                <input aria-label={`Reason if rejecting ${p.senderName}`} placeholder="Reason, if rejecting (the student sees this)" value={notes[p.id] ?? ''} onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })} />
                <button type="button" className="primary" disabled={!!busy} onClick={() => decide(p, true)}>Approve</button>
                <button type="button" disabled={!!busy} onClick={() => decide(p, false)}>Reject</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
