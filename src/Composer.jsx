import { useEffect, useRef, useState } from 'react'
import { ACCEPT, MAX_FILES, isPhoto, prepareFile, sizeLabel } from './attachments.js'
import useDictation from './useDictation.js'
import VoiceRecorder from './VoiceRecorder.jsx'
import CameraCapture, { canUseCamera } from './CameraCapture.jsx'
import { PICTURE_STYLES } from './PicturePanel.jsx'

// The question box: type, speak (🎤 turns speech into text), or add photos and files, like a common chatbot.
// `onPicture(text, style)`: when given, the ＋ menu has "Make a picture", which turns the box into the picture maker.
export default function Composer({ draft, setDraft, onSend, onPicture, busy, blocked, user, placeholder = 'Ask your tutor, or add a photo of your homework…', label = 'Your question' }) {
  const [files, setFiles] = useState([])
  const [adding, setAdding] = useState(0)
  const [note, setNote] = useState('')
  const [menu, setMenu] = useState(false)
  const [voice, setVoice] = useState(false)
  const [shooting, setShooting] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [drawing, setDrawing] = useState(null) // picture mode: the chosen style, or null
  const pick = useRef(null), camera = useRef(null), plus = useRef(null)
  const before = useRef('') // what was typed before speaking, so spoken words are added after it
  const dictation = useDictation((heard) => setDraft(before.current + heard))
  const listening = dictation.state === 'listening'
  // Pictures don't use free tutor questions, so they can be made when the questions are used up.
  const canSend = drawing ? !busy && draft.trim().length >= 3 : !busy && !blocked && !adding && (!!draft.trim() || files.length > 0)

  useEffect(() => {
    if (!menu) return
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !plus.current?.contains(e.target)) setMenu(false) }
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [menu])

  async function add(list) {
    const incoming = [...(list ?? [])]
    if (!incoming.length) return
    setNote('')
    const room = MAX_FILES - files.length - adding
    if (room <= 0) return setNote(`You can attach up to ${MAX_FILES} photos or files to one question.`)
    if (incoming.length > room) setNote(`Only ${MAX_FILES} photos or files can go with one question, so ${incoming.length - room} ${incoming.length - room > 1 ? 'were' : 'was'} left out.`)
    const chosen = incoming.slice(0, room)
    setAdding((n) => n + chosen.length)
    for (const f of chosen) {
      try { const ready = await prepareFile(f); setFiles((all) => (all.length < MAX_FILES ? [...all, ready] : all)) }
      catch (e) { setNote(e.message) }
      finally { setAdding((n) => n - 1) }
    }
  }
  function submit(e) {
    e?.preventDefault()
    if (listening) dictation.stop()
    if (!canSend) return
    if (drawing) return onPicture(draft, drawing)
    onSend(draft, files)
    setFiles([]); setNote('')
  }
  function toggleMic() {
    if (!listening) before.current = draft.trim() ? `${draft.trim()} ` : ''
    dictation.toggle()
  }
  function choose(action) { setMenu(false); action() }
  // The live camera where the browser allows it (laptops too); otherwise the phone's camera app or a photo picker.
  const takePhoto = () => (canUseCamera() ? setShooting(true) : camera.current.click())

  const status = dictation.state === 'starting' ? 'Waiting for the microphone…'
    : listening ? (dictation.live ? 'Listening… your words appear as you speak. Tap 🎤 to stop.' : 'Recording… tap 🎤 to stop and turn it into text.')
      : dictation.state === 'transcribing' ? 'Turning your speech into text…' : ''

  return (
    <>
      {shooting && <CameraCapture onPhoto={(f) => add([f])} onChoose={() => camera.current.click()} onClose={() => setShooting(false)} />}
      {voice && <VoiceRecorder user={user} onClose={() => setVoice(false)} onText={(t) => setDraft((d) => (d.trim() ? `${d.trim()} ${t}` : t))} />}
      <form className={`composer${dragging ? ' dragging' : ''}${listening ? ' listening' : ''}${drawing ? ' drawing' : ''}`} onSubmit={submit}
        onDragOver={(e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setDragging(true) } }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
        onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setDragging(false); add(e.dataTransfer.files) }}>
        {(files.length > 0 || adding > 0) && (
          <ul className="tray" aria-label="Attached photos and files">
            {files.map((f) => (
              <li key={f.id} className="attachment">
                {f.thumb ? <img src={f.thumb} alt="" /> : <span className="file-icon" aria-hidden="true">{isPhoto(f.type) ? '🖼️' : '📄'}</span>}
                <span className="file-name" title={f.name}>{f.name}<small>{sizeLabel(f.size)}</small></span>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((all) => all.filter((x) => x.id !== f.id))}>✕</button>
              </li>
            ))}
            {adding > 0 && <li className="attachment loading" aria-live="polite">Adding…</li>}
          </ul>
        )}
        {drawing && (
          <div className="picture-mode" role="group" aria-label="Make a picture">
            <span className="picture-mode-name">🎨 Make a picture</span>
            <span className="chips picture-styles">
              {PICTURE_STYLES.map(([id, name]) => <button key={id} type="button" aria-pressed={drawing === id} className={drawing === id ? 'on' : ''} onClick={() => setDrawing(id)}>{name}</button>)}
            </span>
            <button type="button" className="link" aria-label="Stop making a picture" onClick={() => setDrawing(null)}>✕</button>
          </div>
        )}
        <textarea rows="2" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={drawing ? 'Describe the picture' : label}
          placeholder={listening ? 'Listening… speak your question' : drawing ? 'Describe the picture, e.g. the parts of a flower with labels' : placeholder}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e) }}
          onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); add(e.clipboardData.files) } }} />
        <div className="composer-bar">
          <div className="plus" ref={plus}>
            <button type="button" className="icon" aria-label="Add photos, files, voice notes or make a picture" aria-haspopup="menu" aria-expanded={menu} title="Add photos, files, voice notes or make a picture" onClick={() => setMenu(!menu)}>＋</button>
            {menu && (
              <div className="menu-list up" role="menu">
                <button type="button" role="menuitem" onClick={() => choose(() => pick.current.click())}>📎 Photos and files</button>
                <button type="button" role="menuitem" onClick={() => choose(takePhoto)}>📷 Take a photo</button>
                <button type="button" role="menuitem" onClick={() => choose(() => setVoice(true))}>🎙️ Voice notes</button>
                {onPicture && <button type="button" role="menuitem" onClick={() => choose(() => setDrawing('diagram'))}>🎨 Make a picture</button>}
              </div>
            )}
          </div>
          <span className="bar-status" role="status">{status}</span>
          <button type="button" className="icon" aria-label="Take a photo" title="Take a photo with your camera" onClick={takePhoto}>📷</button>
          {dictation.supported && (
            <button type="button" className={`icon mic ${dictation.state}`} aria-pressed={listening} onClick={toggleMic}
              disabled={dictation.state === 'starting' || dictation.state === 'transcribing'}
              aria-label={listening ? 'Stop speaking' : 'Speak your question'}
              title={listening ? 'Stop' : `Speak your question${dictation.live ? ' (your browser may send the audio to its maker, such as Google or Apple)' : ''}`}>🎤</button>
          )}
          <button className="primary send" disabled={!canSend}>{drawing ? 'Make picture' : 'Send'}</button>
        </div>
        <input ref={pick} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        {dragging && <div className="drop-hint" aria-hidden="true">Drop photos or files to attach them</div>}
      </form>
      {(note || dictation.message) && <p className="note composer-note" role="status">{note || dictation.message}</p>}
    </>
  )
}
