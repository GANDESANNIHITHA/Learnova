import { useState } from 'react'
import { newSessionId } from './storage.js'
import { CONFIDENCE, countdownText, daysUntil, examTips, makeExam, readiness, sortExams, splitTopics, weakTopics } from './studyTools.js'

// Study tools › Exam prep: each upcoming exam with a countdown, its topics marked by confidence, tips,
// and a practice test on the weakest topics.
export default function ExamPrep({ exams, setExams, today, onQuiz, onPlanner, blocked }) {
  const [adding, setAdding] = useState(!exams.length)
  const change = (id, fn) => setExams((all) => all.map((e) => (e.id === id ? fn(e) : e)))
  return (
    <>
      {adding ? <ExamForm today={today} onCancel={exams.length ? () => setAdding(false) : null}
        onAdd={(exam) => { setExams((all) => [...all, exam]); setAdding(false) }} />
        : <div className="actions"><button className="primary" onClick={() => setAdding(true)}>+ Add an exam</button></div>}
      {sortExams(exams, today).map((exam) => <ExamCard key={exam.id} exam={exam} today={today} blocked={blocked} onQuiz={onQuiz} onPlanner={onPlanner}
        onChange={(fn) => change(exam.id, fn)} onDelete={() => setExams((all) => all.filter((e) => e.id !== exam.id))} />)}
    </>
  )
}

function ExamForm({ today, onAdd, onCancel }) {
  const [form, setForm] = useState({ subject: '', date: '', topics: '' })
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  function add(e) {
    e.preventDefault()
    const exam = makeExam(form, newSessionId(), today)
    if (!exam) return setError('Add the subject and an exam date from today on.')
    onAdd(exam)
  }
  return (
    <form className="box earn-form" onSubmit={add}>
      <h3>Add an exam</h3>
      <div className="earn-grid">
        <label>Subject<input list="subjects" required maxLength={60} placeholder="e.g. Algebra I" value={form.subject} onChange={set('subject')} /></label>
        <label>Exam date<input type="date" required min={today} value={form.date} onChange={set('date')} /></label>
      </div>
      <label>Topics on the exam (one per line or separated by commas)
        <textarea rows={4} placeholder={'e.g. Linear equations\nSlope\nSystems of equations'} value={form.topics} onChange={set('topics')} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary">Add exam</button>
        {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}

function ExamCard({ exam, today, blocked, onQuiz, onPlanner, onChange, onDelete }) {
  const [newTopic, setNewTopic] = useState('')
  const days = daysUntil(exam.date, today), ready = readiness(exam), weak = weakTopics(exam)
  const past = days < 0
  const addTopics = (e) => {
    e.preventDefault()
    const names = splitTopics(newTopic).filter((n) => !exam.topics.some((t) => t.name.toLowerCase() === n.toLowerCase()))
    if (names.length) onChange((x) => ({ ...x, topics: [...x.topics, ...names.map((name) => ({ name, level: 0 }))].slice(0, 30) }))
    setNewTopic('')
  }
  return (
    <section className={`box exam-card${past ? ' past' : ''}`}>
      <div className="exam-head">
        <div><h3>{exam.subject}</h3><small className="hint">{new Date(`${exam.date}T12:00`).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</small></div>
        <span className={`exam-countdown${days <= 3 && !past ? ' soon' : ''}`}>{countdownText(days)}</span>
      </div>
      {exam.topics.length > 0 && <>
        <div className="exam-ready"><span className="small">Ready: <strong>{ready}%</strong></span><progress max={100} value={ready} aria-label={`${exam.subject} readiness`} /></div>
        <ul className="exam-topics">
          {exam.topics.map((t, i) => (
            <li key={t.name}>
              <span>{t.name}</span>
              <span className="marks" role="group" aria-label={`How well I know ${t.name}`}>
                {CONFIDENCE.map((c, level) => <button key={c} type="button" className={t.level === level ? 'on' : ''} aria-pressed={t.level === level}
                  onClick={() => onChange((x) => ({ ...x, topics: x.topics.map((y, j) => (j === i ? { ...y, level } : y)) }))}>{c}</button>)}
                <button type="button" className="link" aria-label={`Remove ${t.name}`} onClick={() => onChange((x) => ({ ...x, topics: x.topics.filter((_, j) => j !== i) }))}>✕</button>
              </span>
            </li>
          ))}
        </ul>
      </>}
      {!past && <form className="add-class" onSubmit={addTopics}>
        <input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="Add a topic" aria-label={`Add a topic to ${exam.subject}`} maxLength={200} />
        <button disabled={!newTopic.trim()}>Add</button>
      </form>}
      <ul className="small exam-tips">{examTips(exam, today).map((t) => <li key={t}>{t}</li>)}</ul>
      {exam.lastScore && <p className="small">Last practice test: <strong>{exam.lastScore.right}/{exam.lastScore.total}</strong> on {exam.lastScore.date}</p>}
      <div className="actions">
        {!past && <button className="primary" disabled={blocked} onClick={() => onQuiz({ subject: exam.subject, topic: (weak.length ? weak : exam.topics.map((t) => t.name)).join(', '), examId: exam.id })}>
          📝 Practice test{weak.length ? ' on weak topics' : ''}</button>}
        {!past && days > 1 && <button onClick={onPlanner}>📅 Make a study plan</button>}
        <button onClick={onDelete}>{past ? 'Remove' : 'Delete exam'}</button>
      </div>
    </section>
  )
}
