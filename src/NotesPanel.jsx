import { useState } from 'react'
import { newSessionId } from './storage.js'
import { isOutOfSyllabus } from './curriculum.js'
import { Markdown } from './Message.jsx'
import { MAX_NOTE, editNote, findNotes, makeNote, summaryRequest } from './studyTools.js'

// Study tools › Notes: the student's own notes by subject, with a tutor summary and "Quiz me on this note".
export default function NotesPanel({ notes, setNotes, today, askTutor, blocked, onQuiz }) {
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [open, setOpen] = useState(null) // a note's id, 'new', or null for the list
  const subjects = [...new Set(notes.map((n) => n.subject).filter(Boolean))].sort()
  const list = findNotes(notes, { query, subject })

  if (open) {
    const note = notes.find((n) => n.id === open)
    return <NoteEditor key={open} note={note} today={today} askTutor={askTutor} blocked={blocked} onQuiz={onQuiz}
      onSave={(saved) => { setNotes((all) => (note ? all.map((n) => (n.id === note.id ? saved : n)) : [saved, ...all])); setOpen(saved.id) }}
      onDelete={() => { setNotes((all) => all.filter((n) => n.id !== open)); setOpen(null) }}
      onSummary={(summary) => setNotes((all) => all.map((n) => (n.id === open ? { ...n, summary } : n)))}
      onClose={() => setOpen(null)} />
  }
  return (
    <>
      <div className="earn-filters">
        <button className="primary" onClick={() => setOpen('new')}>+ New note</button>
        <label>Search<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search my notes" /></label>
        {subjects.length > 0 && <label>Subject
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>}
      </div>
      {!notes.length && <section className="box"><h3>No notes yet</h3><p className="small">Write class notes here, by subject. The tutor can turn a note into revision points or a practice quiz.</p></section>}
      {notes.length > 0 && !list.length && <p className="hint">No notes match your search.</p>}
      <ul className="note-list">
        {list.map((n) => (
          <li key={n.id}>
            <button type="button" className="note-row" onClick={() => setOpen(n.id)}>
              <strong>{n.title}</strong>
              <small className="hint">{[n.subject, `updated ${n.updated}`].filter(Boolean).join(' · ')}</small>
              <span className="small note-preview">{n.body.slice(0, 140)}{n.body.length > 140 ? '…' : ''}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="hint small">Notes stay in this browser.</p>
    </>
  )
}

function NoteEditor({ note, today, askTutor, blocked, onQuiz, onSave, onDelete, onSummary, onClose }) {
  const [form, setForm] = useState(() => ({ title: note?.title ?? '', subject: note?.subject ?? '', body: note?.body ?? '' }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const changed = !note || ['title', 'subject', 'body'].some((k) => form[k] !== (note[k] ?? ''))
  function save(e) {
    e?.preventDefault()
    const saved = note ? editNote(note, form, today) : makeNote(form, newSessionId(), today)
    if (!saved) return setError('Write a title or some notes first.')
    setError(''); onSave(saved)
  }
  async function summarize() {
    setBusy(true); setError('')
    try {
      const reply = await askTutor(summaryRequest(note))
      if (isOutOfSyllabus(reply)) setError(reply)
      else onSummary(reply)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <form className="box earn-form note-editor" onSubmit={save}>
      <div className="quiz-head"><h3>{note ? 'Edit note' : 'New note'}</h3><button type="button" className="link" onClick={onClose}>← All notes</button></div>
      <div className="earn-grid">
        <label>Title<input maxLength={80} placeholder="e.g. Cell structure" value={form.title} onChange={set('title')} /></label>
        <label>Subject<input list="subjects" maxLength={40} placeholder="e.g. Biology" value={form.subject} onChange={set('subject')} /></label>
      </div>
      <label>Notes<textarea rows={12} maxLength={MAX_NOTE} placeholder="Write or paste your notes here…" value={form.body} onChange={set('body')} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" disabled={!changed}>{note ? (changed ? 'Save changes' : 'Saved ✓') : 'Save note'}</button>
        {note && !changed && note.body && <>
          <button type="button" disabled={busy || blocked} onClick={summarize}>{busy ? 'Summarizing…' : '✨ Summarize for revision'}</button>
          <button type="button" disabled={blocked} onClick={() => onQuiz({ subject: note.subject, topic: note.title, notes: note.body })}>📝 Quiz me on this note</button>
        </>}
        {note && (confirmDelete
          ? <><span className="small">Delete this note for good?</span><button type="button" onClick={onDelete}>Yes, delete</button><button type="button" onClick={() => setConfirmDelete(false)}>Keep it</button></>
          : <button type="button" onClick={() => setConfirmDelete(true)}>Delete</button>)}
      </div>
      {note?.summary && <section className="note-summary">
        <h4>Revision summary</h4>
        <Markdown text={note.summary} />
      </section>}
    </form>
  )
}
