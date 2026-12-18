import { useEffect, useRef, useState } from 'react'
import { newSessionId } from './storage.js'
import { keepablePicture } from './attachments.js'
import { PictureResult } from './Message.jsx'

export const PICTURE_STYLES = [['diagram', '📐 Diagram'], ['illustration', '🎨 Illustration'], ['cartoon', '😀 Cartoon'], ['realistic', '📷 Realistic']]
const IDEAS = ['The water cycle with labels', 'Parts of a plant cell', 'The planets of the solar system in order', 'Layers of the Earth', 'How a bill becomes a law, as a flow chart', 'The human heart with labels']
const KEEP = 10 // pictures kept in this browser (smaller copies)

// Study tools › Pictures: a chat with the picture maker. The student describes a picture, and Learnova answers with
// the picture and a short explanation in simple words. `items`: the saved pictures, oldest first.
export default function PicturePanel({ items, setItems, drawPicture }) {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('diagram')
  const [busy, setBusy] = useState(null) // the request being made: { prompt, style }
  const [waking, setWaking] = useState(false)
  const [error, setError] = useState(null)
  const [full, setFull] = useState({}) // full-size pictures made while this page is open, by id
  const [count, setCount] = useState(null)
  const bottom = useRef(null)
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }) }, [items.length, busy, error])

  async function make(text = prompt, kind = style) {
    const clean = text.trim()
    if (clean.length < 3 || busy) return
    setBusy({ prompt: clean, style: kind }); setError(null); setPrompt('')
    try {
      const p = await drawPicture(clean, kind, () => setWaking(true))
      const id = newSessionId()
      const src = await keepablePicture(p.src)
      setFull((f) => ({ ...f, [id]: p.src }))
      setItems((all) => [...all, { id, prompt: clean, style: kind, src, explanation: p.explanation, at: Date.now() }].slice(-KEEP))
      setCount({ used: p.used, limit: p.limit })
    } catch (err) {
      setError({ message: err.message, prompt: clean, style: kind })
    } finally { setBusy(null); setWaking(false) }
  }
  const left = count ? Math.max(0, count.limit - count.used) : null
  const styleName = (id) => PICTURE_STYLES.find(([s]) => s === id)?.[1] ?? ''

  return (
    <section className="box picture-chat">
      <div className="quiz-head">
        <h3>🎨 Picture maker</h3>
        {items.length > 0 && <button type="button" className="link" onClick={() => { setItems(() => []); setFull({}) }}>Clear pictures</button>}
      </div>
      <div className="picture-thread" aria-live="polite">
        {!items.length && !busy && !error && (
          <div className="welcome picture-welcome">
            <p><strong>Describe a picture that helps you learn.</strong> Learnova draws it and explains it in simple words.</p>
            <div className="chips">{IDEAS.map((i) => <button key={i} type="button" onClick={() => make(i)}>{i}</button>)}</div>
          </div>
        )}
        {items.map((it) => (
          <div key={it.id}>
            <div className="msg user"><div className="bubble"><p>{it.prompt}</p><small className="picture-style-tag">{styleName(it.style)}</small></div></div>
            <div className="msg tutor"><div className="bubble picture-bubble"><PictureResult src={it.src} full={full[it.id]} prompt={it.prompt} explanation={it.explanation} /></div></div>
          </div>
        ))}
        {(busy || error) && <div className="msg user"><div className="bubble"><p>{(busy ?? error).prompt}</p><small className="picture-style-tag">{styleName((busy ?? error).style)}</small></div></div>}
        {busy && <div className="msg tutor"><div className="bubble picture-bubble">
          <div className="picture-making" aria-hidden="true"><span>🎨</span></div>
          <p className="typing">{waking ? 'Waking up the tutor… this can take up to a minute.' : 'Making your picture…'}</p>
        </div></div>}
        {error && <div className="error" role="alert"><span>{error.message}</span><button type="button" onClick={() => make(error.prompt, error.style)}>Try again</button></div>}
        <div ref={bottom} />
      </div>
      <form className="composer picture-composer" onSubmit={(e) => { e.preventDefault(); make() }}>
        <textarea rows="2" maxLength={400} value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Describe the picture"
          placeholder="Describe the picture, e.g. the water cycle with labels"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); make() } }} />
        <div className="composer-bar">
          <div className="chips picture-styles" role="radiogroup" aria-label="Picture style">
            {PICTURE_STYLES.map(([id, label]) => <button key={id} type="button" role="radio" aria-checked={style === id} className={style === id ? 'on' : ''} onClick={() => setStyle(id)}>{label}</button>)}
          </div>
          <span className="bar-status">{left != null ? `${left} of ${count.limit} left today` : ''}</span>
          <button className="primary send" disabled={!!busy || prompt.trim().length < 3 || left === 0}>Make picture</button>
        </div>
      </form>
      <p className="hint small">A few pictures a day, for study topics only. AI pictures can have mistakes, especially in labels: check them against your textbook. Learnova keeps your last {KEEP} pictures in this browser, smaller; download the ones you want to keep.</p>
    </section>
  )
}
