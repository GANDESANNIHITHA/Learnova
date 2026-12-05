import { useState } from 'react'
import { createPortal, getPortal, updatePortal } from './server.js'
import { keepMyPortal, myPortals, portalColors, portalLink } from './portal.js'
import { pictureDataUrl } from './attachments.js'
import applettek from './assets/applettek-logo.png'

const EMPTY = { slug: '', name: '', tagline: '', logo: '', primary: '#4f46e5', accent: '#7c3aed' }

// For schools and coaching centres: make your own StudyMate portal with your logo, name and colours,
// then share its link with your students.
export default function PortalPage({ onUse }) {
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null) // { slug, editKey } when changing an existing portal
  const [made, setMade] = useState(null) // { slug, editKey } after creating
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [open, setOpen] = useState({ slug: '', editKey: '' })
  const mine = myPortals()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function addLogo(file) {
    if (!file) return
    setError('')
    try { setForm((f) => ({ ...f, logo: '' })); const logo = await pictureDataUrl(file, { side: 512, maxChars: 390000 }); setForm((f) => ({ ...f, logo })) } catch (e) { setError(e.message) }
  }
  async function save(e) {
    e.preventDefault()
    setError(''); setNote(''); setBusy(true)
    try {
      const { slug, ...fields } = form
      if (editing) {
        const p = (await updatePortal({ slug: editing.slug, editKey: editing.editKey, ...fields })).portal
        setNote(`Saved. Students using ${p.name}'s link see the changes next time they open StudyMate.`)
      } else {
        const out = await createPortal({ slug: slug.trim().toLowerCase(), ...fields })
        keepMyPortal(out.portal.slug, out.editKey)
        setMade({ slug: out.portal.slug, editKey: out.editKey })
        setEditing({ slug: out.portal.slug, editKey: out.editKey })
      }
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  async function load(slug, editKey) {
    setError(''); setNote(''); setMade(null); setBusy(true)
    try {
      const p = (await getPortal(slug.trim().toLowerCase())).portal
      setForm({ ...EMPTY, ...p, tagline: p.tagline ?? '', logo: p.logo ?? '' })
      setEditing({ slug: p.slug, editKey })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); setNote('Copied.') } catch { setNote(text) } }

  return (
    <div className="portal-page">
      <div className="portal-intro">
        <h2>{editing ? `Edit ${form.name || 'your'} portal` : 'Your school\'s own StudyMate portal'}</h2>
        <p className="hint">Upload your school's logo, choose its colours, and share your own link. Your students see your branding when they sign in and study.</p>
      </div>
      {mine.length > 0 && !editing && (
        <p className="small">Your portals: {mine.map((p) => <button key={p.slug} type="button" className="link" onClick={() => load(p.slug, p.editKey)}>{p.slug}</button>)}</p>
      )}
      <div className="portal-grid">
        <form className="stack portal-form" onSubmit={save}>
          <label>School or centre name<input required maxLength={60} value={form.name} onChange={set('name')} placeholder="e.g. Green Valley High School" /></label>
          {!editing && (
            <label>Web address name
              <input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} placeholder="e.g. green-valley" minLength={3} maxLength={40} />
              <span className="hint small">Your link will end with ?portal={form.slug || 'green-valley'}</span>
            </label>
          )}
          <label>Tagline (optional)<input maxLength={100} value={form.tagline} onChange={set('tagline')} placeholder="e.g. Learning together, every day" /></label>
          <div className="logo-upload">
            <span>Logo</span>
            {form.logo ? <div className="logo-preview"><img src={form.logo} alt="Your logo" /><button type="button" onClick={() => setForm({ ...form, logo: '' })}>Remove</button></div> : null}
            <label className="proof-drop">
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { addLogo(e.target.files[0]); e.target.value = '' }} />
              🖼️ {form.logo ? 'Choose a different logo' : 'Upload your logo (PNG, JPG or WebP)'}
            </label>
          </div>
          <div className="fields">
            <label>Main colour<input type="color" value={form.primary} onChange={set('primary')} /></label>
            <label>Second colour<input type="color" value={form.accent} onChange={set('accent')} /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {note && <p className="banner" role="status">{note}</p>}
          <button className="primary" disabled={busy}>{busy ? 'Saving… (the server may take a minute to wake up)' : editing ? 'Save changes' : 'Create my portal'}</button>
          {editing && <button type="button" className="link" onClick={() => { setEditing(null); setMade(null); setForm(EMPTY) }}>Make a new portal instead</button>}
        </form>
        <div className="portal-preview" style={portalColors(form)} aria-label="Preview">
          <span className="hint small">Preview of your sign-in page</span>
          <div className="preview-panel">
            <div className="brand">
              <span className="logo-badge"><img src={form.logo || applettek} alt="" /></span>
              <span><strong>{form.name || 'Your school'}</strong><small>{form.tagline || 'StudyMate by Applettek'}</small></span>
            </div>
            <p className="preview-title">Your AI tutor from kindergarten to master's</p>
            <span className="preview-button">Log in</span>
          </div>
        </div>
      </div>
      {made && (
        <section className="portal-made" role="status">
          <h3>🎉 Your portal is ready</h3>
          <p>Share this link with your students:</p>
          <div className="zelle-box light"><code>{portalLink(made.slug)}</code><button type="button" onClick={() => copy(portalLink(made.slug))}>Copy link</button></div>
          <p><strong>Save your edit key.</strong> You need it to change your portal on another device or browser:</p>
          <div className="zelle-box light"><code>{made.editKey}</code><button type="button" onClick={() => copy(made.editKey)}>Copy key</button></div>
          <button type="button" className="primary" onClick={() => onUse?.(made.slug)}>Use my portal now</button>
        </section>
      )}
      {!editing && (
        <details className="box">
          <summary>Edit a portal you made on another device</summary>
          <form className="fields" onSubmit={(e) => { e.preventDefault(); load(open.slug, open.editKey) }}>
            <label>Web address name<input required value={open.slug} onChange={(e) => setOpen({ ...open, slug: e.target.value })} /></label>
            <label>Edit key<input required type="password" value={open.editKey} onChange={(e) => setOpen({ ...open, editKey: e.target.value })} /></label>
            <button className="end" disabled={busy}>Open</button>
          </form>
        </details>
      )}
    </div>
  )
}
