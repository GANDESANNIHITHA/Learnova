import { useState } from 'react'
import { newSessionId } from './storage.js'
import { ageOn } from './earn.js'
import { DEALS, DEAL_CATEGORIES, ageNote, couponStatus, dealsFor, makeCoupon, sortCoupons, toggleSaved } from './deals.js'

// Deals: free coupons and student discounts (US), and the student's own coupon wallet. Saved in the student's data.
export default function DealsView({ data, update, level, today }) {
  const deals = data.deals ?? {}
  const setDeals = (patch) => update((d) => ({ deals: { ...(d.deals ?? {}), ...patch } }))
  const [page, setPage] = useState('offers')
  const coupons = deals.coupons ?? []
  return (
    <div className="earn deals">
      <section className="box earn-intro">
        <h2>Student deals &amp; free coupons</h2>
        <p className="small">Free tools, free plans and student prices from well-known companies in the US, plus a wallet for your own coupon codes.</p>
      </section>
      <div className="plan-tabs" role="tablist" aria-label="Deals pages">
        <button role="tab" aria-selected={page === 'offers'} className={page === 'offers' ? 'on' : ''} onClick={() => setPage('offers')}>🎁 Free &amp; student deals</button>
        <button role="tab" aria-selected={page === 'coupons'} className={page === 'coupons' ? 'on' : ''} onClick={() => setPage('coupons')}>🎟️ My coupons{coupons.length ? ` (${coupons.length})` : ''}</button>
      </div>
      {page === 'offers'
        ? <Offers saved={deals.saved ?? []} onSave={(id) => setDeals({ saved: toggleSaved(deals.saved, id) })} level={level} age={ageOn(data.earn?.birthDate, today)} />
        : <Coupons coupons={coupons} setCoupons={(fn) => update((d) => ({ deals: { ...(d.deals ?? {}), coupons: fn(d.deals?.coupons ?? []) } }))} today={today} />}
    </div>
  )
}

function Offers({ saved, onSave, level, age }) {
  const [category, setCategory] = useState('')
  const [freeOnly, setFreeOnly] = useState(false)
  const [savedOnly, setSavedOnly] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [query, setQuery] = useState('')
  const list = dealsFor(level.id, { category, freeOnly, query, savedOnly, saved, showAll })
  const forLevel = dealsFor(level.id).length
  return (
    <>
      <div className="earn-filters">
        <label>Search<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. music, coding, books" /></label>
        <label>Type
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All types</option>
            {DEAL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} /> Free only</label>
        <label className="check"><input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} /> Saved ({saved.length})</label>
        <label className="check"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show all levels ({forLevel} of {DEALS.length} fit {level.label.split(',').at(-1).trim()})</label>
      </div>
      {!list.length && <p className="hint">No offers match. Try another type, or tick “Show all levels”.</p>}
      <div className="job-cards">
        {list.map((d) => {
          const isSaved = saved.includes(d.id), note = ageNote(d, age)
          return (
            <section key={d.id} className={`box job-card deal-card${note.tooYoung ? ' locked' : ''}`}>
              <div className="deal-top">
                <small className="skill-name">{d.category}</small>
                <button type="button" className="link save-deal" aria-pressed={isSaved} aria-label={isSaved ? `Remove ${d.name} from saved` : `Save ${d.name}`} onClick={() => onSave(d.id)}>{isSaved ? '★ Saved' : '☆ Save'}</button>
              </div>
              <h3>{d.name}</h3>
              <p className={`pill ${d.kind === 'free' ? 'approved' : 'pending'}`}>{d.kind === 'free' ? 'FREE' : 'Student price'}</p>
              <p className="small">{d.offer}</p>
              <p className="small"><strong>How to get it:</strong> {d.how}</p>
              {note.text && <p className={`small ${note.tooYoung ? 'form-error' : 'hint'}`}>{note.tooYoung ? '🔒 ' : ''}{note.text}</p>}
              <a className="button deal-link" href={d.url} target="_blank" rel="noopener noreferrer">Get it on the official site ↗</a>
            </section>
          )
        })}
      </div>
      <section className="box deals-safety">
        <h3>Stay safe with deals</h3>
        <ul className="small">
          <li>Only sign up on the company’s official site. These links go straight there.</li>
          <li>Offers and prices change. Read the terms before you sign up, and set a reminder to cancel a free trial you don’t want to pay for.</li>
          <li>Never pay for a “free” coupon, and never share passwords or bank details to get one.</li>
          <li>Under 18? Ask a parent before signing up or buying anything.</li>
        </ul>
        <p className="hint small">Learnova isn’t paid for these links.</p>
      </section>
    </>
  )
}

const blank = { store: '', code: '', offer: '', expires: '' }

function Coupons({ coupons, setCoupons, today }) {
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  function add(e) {
    e.preventDefault()
    const c = makeCoupon(form, newSessionId(), today)
    if (!c) return setError('Add the store and a code or what the coupon gives.')
    setCoupons((all) => [c, ...all]); setForm(blank); setError('')
  }
  async function copy(c) {
    try { await navigator.clipboard.writeText(c.code); setCopied(c.id); setTimeout(() => setCopied(''), 2000) } catch { setCopied('') }
  }
  const list = sortCoupons(coupons, today)
  const soon = list.filter((c) => couponStatus(c, today).state === 'soon')
  return (
    <>
      {soon.length > 0 && <p className="banner warn-banner" role="status">⏰ {soon.length === 1 ? `Your ${soon[0].store} coupon expires soon.` : `${soon.length} coupons expire soon.`} Use {soon.length === 1 ? 'it' : 'them'} before {soon.length === 1 ? 'it runs' : 'they run'} out.</p>}
      <form className="box earn-form" onSubmit={add}>
        <h3>Add a coupon</h3>
        <p className="hint small">Keep codes from stores, your school or student-discount sites in one place. They stay in this browser.</p>
        <div className="earn-grid">
          <label>Store<input required maxLength={60} placeholder="e.g. Barnes & Noble" value={form.store} onChange={set('store')} /></label>
          <label>Code (optional)<input maxLength={40} placeholder="e.g. STUDENT10" value={form.code} onChange={set('code')} /></label>
          <label>What it gives<input maxLength={120} placeholder="e.g. 10% off textbooks" value={form.offer} onChange={set('offer')} /></label>
          <label>Expires (optional)<input type="date" min={today} value={form.expires} onChange={set('expires')} /></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions"><button className="primary">Add coupon</button></div>
      </form>
      {!list.length && <p className="hint">No coupons yet. Add one above, or find free offers under “Free &amp; student deals”.</p>}
      <ul className="coupon-list">
        {list.map((c) => {
          const s = couponStatus(c, today)
          return (
            <li key={c.id} className={`coupon ${s.state}`}>
              <div className="coupon-main">
                <strong>{c.store}</strong>
                {c.offer && <span className="small">{c.offer}</span>}
                <small className="hint">{s.text}</small>
              </div>
              {c.code && <code className="coupon-code">{c.code}</code>}
              <span className="actions">
                {c.code && s.state !== 'expired' && <button type="button" onClick={() => copy(c)}>{copied === c.id ? '✓ Copied' : 'Copy code'}</button>}
                {s.state !== 'expired' && <button type="button" onClick={() => setCoupons((all) => all.map((x) => (x.id === c.id ? { ...x, used: !x.used } : x)))}>{c.used ? 'Not used yet' : 'Mark used'}</button>}
                <button type="button" aria-label={`Delete the ${c.store} coupon`} onClick={() => setCoupons((all) => all.filter((x) => x.id !== c.id))}>Delete</button>
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
