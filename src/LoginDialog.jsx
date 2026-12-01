import { useState } from 'react'
import { logIn, signUp } from './auth.js'
import Modal from './Modal.jsx'

export default function LoginDialog({ onDone, onClose }) {
  const [creating, setCreating] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { onDone(await (creating ? signUp : logIn)(username, password, remember)) }
    catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <Modal title={creating ? 'Create account' : 'Log in'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label>Username
          <input autoFocus required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label>Password
          <input required type="password" autoComplete={creating ? 'new-password' : 'current-password'}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me on this device
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{creating ? 'Create account' : 'Log in'}</button>
        <button type="button" className="link" onClick={() => { setCreating(!creating); setError('') }}>
          {creating ? 'I already have an account' : 'Create a new account'}
        </button>
        <p className="hint small">Accounts are saved only in this browser. Don't reuse an important password.</p>
      </form>
    </Modal>
  )
}
