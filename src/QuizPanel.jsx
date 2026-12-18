import { useState } from 'react'
import { isOutOfSyllabus } from './curriculum.js'
import { Markdown } from './Message.jsx'
import { DIFFICULTIES, QUIZ_SIZES, parseQuiz, quizMessage, quizRequest, scoreQuiz } from './studyTools.js'

// Study tools › Quiz: the tutor writes a multiple-choice quiz; the student answers one question at a time.
// `preset`: { subject, topic, notes, examId, test } from Notes ("Quiz me"), Exam prep ("Practice test") or Test prep ("Practice").
export default function QuizPanel({ preset, results, onResult, askTutor, blocked, onPro }) {
  const [form, setForm] = useState(() => ({ subject: preset?.subject ?? '', topic: preset?.topic ?? '', count: 5, difficulty: 'Medium' }))
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState([])
  const [at, setAt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const notes = preset?.notes ?? ''

  async function start(e) {
    e?.preventDefault()
    if (!form.subject.trim() && !form.topic.trim()) return setError({ message: 'Choose a subject or type a topic.' })
    setBusy(true); setError(null)
    try {
      const reply = await askTutor(quizRequest({ ...form, notes, test: preset?.test }))
      if (isOutOfSyllabus(reply)) return setError({ message: reply, syllabus: true })
      const q = parseQuiz(reply)
      if (!q) return setError({ message: 'The tutor’s quiz couldn’t be read. Please press Make quiz again.' })
      setQuiz(q); setAnswers([]); setAt(0)
    } catch (err) {
      setError({ message: err.message, limited: !!err.limited })
    } finally { setBusy(false) }
  }
  function pick(i) {
    if (answers[at] !== undefined) return
    const next = [...answers]; next[at] = i; setAnswers(next)
    if (next.filter((a) => a !== undefined).length === quiz.questions.length) {
      const s = scoreQuiz(quiz.questions, next)
      onResult({ title: quiz.title, subject: form.subject.trim(), topic: form.topic.trim(), right: s.right, total: s.total, examId: preset?.examId })
    }
  }

  if (quiz) {
    const done = answers.filter((a) => a !== undefined).length === quiz.questions.length && at >= quiz.questions.length
    if (done) {
      const s = scoreQuiz(quiz.questions, answers)
      return (
        <section className="box quiz">
          <h3>{quiz.title}: results</h3>
          <p className="quiz-score"><strong>{s.right} / {s.total}</strong> ({s.pct}%) · {quizMessage(s.pct)}</p>
          <ol className="quiz-review">
            {quiz.questions.map((q, i) => (
              <li key={i} className={answers[i] === q.answer ? 'right' : 'wrong'}>
                <Markdown text={q.q} />
                <p className="small">{answers[i] === q.answer ? '✓ ' : `✗ You chose: ${q.choices[answers[i]]} · `}Answer: <Markdown inline text={q.choices[q.answer]} /></p>
                {q.why && <div className="small hint"><Markdown text={q.why} /></div>}
              </li>
            ))}
          </ol>
          <div className="actions">
            <button className="primary" onClick={() => { setAnswers([]); setAt(0) }}>Retake this quiz</button>
            <button onClick={() => setQuiz(null)}>Make a new quiz</button>
          </div>
        </section>
      )
    }
    const q = quiz.questions[at], chosen = answers[at]
    return (
      <section className="box quiz">
        <div className="quiz-head"><h3>{quiz.title}</h3><span className="hint small">Question {at + 1} of {quiz.questions.length}</span></div>
        <progress max={quiz.questions.length} value={at + (chosen !== undefined ? 1 : 0)} aria-label="Quiz progress" />
        <div className="quiz-question"><Markdown text={q.q} /></div>
        <div className="quiz-choices" role="group" aria-label="Answers">
          {q.choices.map((c, i) => {
            const state = chosen === undefined ? '' : i === q.answer ? ' right' : i === chosen ? ' wrong' : ''
            return <button key={i} type="button" className={`quiz-choice${state}`} aria-pressed={chosen === i} disabled={chosen !== undefined && i !== chosen && i !== q.answer} onClick={() => pick(i)}>
              <span className="letter">{'ABCDEF'[i]}</span> <Markdown inline text={c} />
            </button>
          })}
        </div>
        {chosen !== undefined && <div className={`quiz-feedback ${chosen === q.answer ? 'right' : 'wrong'}`} role="status">
          <strong>{chosen === q.answer ? '✓ Correct!' : '✗ Not quite.'}</strong>
          {q.why && <Markdown text={q.why} />}
        </div>}
        <div className="actions">
          {chosen !== undefined && <button className="primary" onClick={() => setAt(at + 1)}>{at + 1 < quiz.questions.length ? 'Next question' : 'See my score'}</button>}
          <button onClick={() => setQuiz(null)}>Stop quiz</button>
        </div>
      </section>
    )
  }

  return (
    <>
      <form className="box earn-form quiz-setup" onSubmit={start}>
        <h3>Make a practice quiz</h3>
        {notes && <p className="small tag">📒 From your notes{preset?.topic ? `: ${preset.topic}` : ''}</p>}
        <div className="earn-grid">
          <label>Subject<input list="subjects" maxLength={60} placeholder="e.g. Biology" value={form.subject} onChange={set('subject')} /></label>
          <label>Topic<input maxLength={200} placeholder="e.g. photosynthesis" value={form.topic} onChange={set('topic')} /></label>
          <label>Questions<select value={form.count} onChange={set('count')}>{QUIZ_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Difficulty<select value={form.difficulty} onChange={set('difficulty')}>{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</select></label>
        </div>
        {error && <div className={error.syllabus ? 'syllabus-alert box' : 'error'} role="alert">
          <span>{error.message}</span>
          {error.limited && <button type="button" onClick={onPro}>Get Applettek Pro</button>}
        </div>}
        <div className="actions">
          <button className="primary" disabled={busy || blocked}>{busy ? 'The tutor is writing your quiz…' : 'Make quiz'}</button>
          {blocked && <button type="button" className="link" onClick={onPro}>Free questions used up: get Applettek Pro</button>}
        </div>
        <p className="hint small">Each quiz uses one tutor question. AI answers can be wrong; check with your teacher if unsure.</p>
      </form>
      {results.length > 0 && <section className="box">
        <h3>Recent quizzes</h3>
        <ul className="quiz-history small">
          {results.slice(0, 8).map((r, i) => <li key={i}><span>{r.date} · {r.title}</span><strong>{r.right}/{r.total}</strong></li>)}
        </ul>
      </section>}
    </>
  )
}
