import { useState } from 'react'
import { logIn, signUp } from './auth.js'
import { reportSignup } from './server.js'
import { flushSignups, queueLogin, queueSignup } from './signupReport.js'
import logo from './assets/applettek-logo.png'
import StudyBuddy from './StudyBuddy.jsx'

// The only screen people see until they log in or create an account.
// With a school portal, the school's logo and name are shown, with Learnova by Applettek underneath.
export default function SignIn({ onDone, portal }) {
  const [creating, setCreating] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    let name
    try { name = await (creating ? signUp : logIn)(username, password, remember) }
    catch (err) { setError(err.message); setBusy(false); return }
    // For the admin's new-user count and student-activity CSV; never blocks signing in.
    if (creating) queueSignup(name, portal?.slug); else queueLogin(name, portal?.slug)
    flushSignups(reportSignup)
    onDone(name)
  }

  return (
    <div className="signin">
      <section className="signin-intro">
        <div className="brand">
          <span className="logo-badge"><img src={portal?.logo || logo} alt={portal?.name ?? 'Applettek'} /></span>
          <span><strong>{portal?.name ?? 'Applettek AI Students'}</strong><small>{portal ? `${portal.tagline ? `${portal.tagline} · ` : ''}Learnova by Applettek` : 'Learn. Grow. Earn with Integrity.'}</small></span>
        </div>
        <div className="signin-pitch">
          <h1>Your AI tutor from kindergarten to master's</h1>
          <figure className="signin-art">
            <StudyBuddy />
            <figcaption>Focus today. Build your dream career tomorrow.</figcaption>
          </figure>
          <ul>
            <li><span aria-hidden="true">✦</span>An AI tutor that explains step by step, at your grade</li>
            <li><span aria-hidden="true">◎</span>Study plans that fit your exams, scores and holidays</li>
            <li><span aria-hidden="true">↗</span>Find weak topics from low marks and practice them</li>
          </ul>
        </div>
      </section>
      <form className="signin-card stack" onSubmit={submit}>
        <img className="card-logo" src={portal?.logo || logo} alt={portal?.name ?? 'Applettek'} />
        {!portal && <p className="card-brand"><strong>Applettek AI Students</strong><small>Learn. Grow. Earn with Integrity.</small></p>}
        <h2>{creating ? 'Create your account' : 'Log in to Learnova'}</h2>
        <p className="hint small welcome">{creating ? '🚀 Start your journey: it takes a few seconds.' : '👋 Welcome back! Ready to keep learning?'}</p>
        <label>Username
          <input autoFocus required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label>Password
          <input required type="password" autoComplete={creating ? 'new-password' : 'current-password'} minLength={creating ? 8 : undefined}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me on this device
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Log in'}</button>
        <p className="small switch">{creating ? 'Already have an account?' : 'New to Learnova?'}{' '}
          <button type="button" className="link" onClick={() => { setCreating(!creating); setError('') }}>
            {creating ? 'Log in' : 'Create an account'}
          </button>
        </p>
        <p className="hint small">Accounts are saved only in this browser. Don't reuse an important password. Your username, when you sign up and log in, and the questions you ask the tutor are shared with Learnova's admin; your password never leaves this browser.</p>
      </form>
    </div>
  )
}
