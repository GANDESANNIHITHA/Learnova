import { useEffect, useRef, useState } from 'react'
import Message from './Message.jsx'
import { dateKey, newSessionId } from './storage.js'
import { addDays } from './plan/dates.js'
import { isOutOfSyllabus } from './curriculum.js'
import { CARDS, SKILLS, answered, canDo, coachMessage, exercise, record, talkLength, voiceCoachMessage } from './lifeSkills.js'
import VoicePractice from './VoicePractice.jsx'


// Life skills: practise speaking up, handling setbacks and taking responsibility, in short school situations.
export default function LifeSkillsView({ progress = {}, setProgress, focus, coach, onSchedule, level }) {
  const [open, setOpen] = useState(() => (focus?.id && exercise(focus.id) ? { id: focus.id, context: focus.context ?? '' } : null))
  useEffect(() => { if (focus?.id && exercise(focus.id)) setOpen({ id: focus.id, context: focus.context ?? '' }) }, [focus?.at])
  if (open) return <Exercise key={`${open.id}-${focus?.at ?? ''}`} ex={exercise(open.id)} context={open.context} progress={progress} setProgress={setProgress} coach={coach} onSchedule={onSchedule} onBack={() => setOpen(null)} />
  const ready = new Set(CARDS.map((e) => e.skill))
  return (
    <div className="skills">
      <section className="box skills-intro">
        <h2>Life skills</h2>
        <p className="small">Practice speaking up, handling setbacks, working with others and taking responsibility, with short school situations. Write or say what you'd do, and get one complete summary: what works, how to make it better, and an improved version.</p>
        <p className="hint small">Text only: nothing is recorded. What you write goes to the AI tutor for feedback and isn't kept.{level.id === 'elem' ? ' These are made for grades 6 to 12; younger students can try them with a parent.' : ''}</p>
      </section>
      <section className="box">
        <h2>Skills I've practiced</h2>
        <ul className="can-do">
          {CARDS.map((e) => (
            <li key={e.id} className={canDo(progress, e.id) ? 'yes' : ''}>
              <span aria-hidden="true">{canDo(progress, e.id) ? '✓' : '○'}</span> {e.canDo}
              <small>{canDo(progress, e.id) ? ` · practiced ${progress[e.id].attempts} time${progress[e.id].attempts > 1 ? 's' : ''}` : ' · not yet'}</small>
            </li>
          ))}
        </ul>
      </section>
      <div className="exercise-cards">
        {CARDS.map((e) => (
          <section key={e.id} className="box exercise-card">
            <small className="skill-name">{SKILLS.find((s) => s.id === e.skill).name}</small>
            <h3>{e.title}</h3>
            <p className="small">{e.situation}</p>
            <button className="primary" onClick={() => setOpen({ id: e.id, context: '' })}>{progress[e.id]?.attempts ? 'Practice again' : 'Start'}</button>
          </section>
        ))}
      </div>
      <section className="box coming">
        <h2>Coming next</h2>
        <ul className="rows">
          {SKILLS.filter((s) => !ready.has(s.id)).map((s) => <li key={s.id}><span><strong>{s.name}</strong> <span className="hint">{s.situation}</span></span></li>)}
        </ul>
      </section>
    </div>
  )
}

function Exercise({ ex, context, progress, setProgress, coach, onSchedule, onBack }) {
  const [answers, setAnswers] = useState({})
  const [summary, setSummary] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [earned, setEarned] = useState(false)
  const [copied, setCopied] = useState(false)
  const [step, setStep] = useState('')
  const [due, setDue] = useState(() => addDays(dateKey(), 1))
  const [scheduled, setScheduled] = useState(false)
  const [mode, setMode] = useState('write') // write | say
  const [round, setRound] = useState(0)
  const session = useRef(`skills-${ex.id}-${newSessionId()}`.slice(0, 80))
  const talk = ex.id === 'one-minute-talk' ? talkLength(answers.talk ?? '') : null
  const done = summary && !isOutOfSyllabus(summary)
  const asking = ex.mode === 'answer' // a question to answer, not a response to coach

  function ask(e) {
    e.preventDefault()
    if (answered(ex, answers) && !busy) send(coachMessage(ex, answers, context))
  }
  async function send(text) {
    setBusy(true); setError('')
    try {
      // A fresh chat each time, so every summary stands on its own.
      const reply = await coach(`${session.current}-${round}`.slice(0, 80), ex, text)
      setSummary(reply)
      if (!isOutOfSyllabus(reply)) {
        const next = record(progress, ex.id, dateKey())
        setProgress(() => next)
        if (!canDo(progress, ex.id)) setEarned(true)
      }
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  function startOver() { setSummary(''); setAnswers({}); setEarned(false); setCopied(false); setScheduled(false); setStep(''); setRound((n) => n + 1) }
  async function copy() {
    try { await navigator.clipboard.writeText(summary.replace(/\*\*/g, '')); setCopied(true) } catch { setError('Copy did not work here: select the summary and copy it yourself.') }
  }

  return (
    <div className="skills">
      <button className="link back" onClick={onBack}>← All life skills</button>
      <section className="box exercise">
        <small className="skill-name">{SKILLS.find((s) => s.id === ex.skill).name}</small>
        <h2>{ex.title}</h2>
        <div className="situation"><strong>The situation</strong><p>{ex.situation}</p>{context && <p className="small"><strong>Your real situation:</strong> {context}</p>}</div>
        {!summary && <>
          <details className="tips"><summary>Tips</summary><ul>{ex.tips.map((t) => <li key={t}>{t}</li>)}</ul></details>
          <div className="plan-tabs small-tabs practice-mode" role="group" aria-label="How to practice">
            <button type="button" className={mode === 'write' ? 'on' : ''} aria-pressed={mode === 'write'} onClick={() => setMode('write')}>✍️ Write it</button>
            <button type="button" className={mode === 'say' ? 'on' : ''} aria-pressed={mode === 'say'} onClick={() => setMode('say')}>🎙️ Say it out loud</button>
          </div>
          {mode === 'say' && <>
            <p className="small">{ex.id === 'one-minute-talk' ? 'Give your talk out loud, as if you were in front of the class. Aim for about one minute.' : asking ? 'Say your question out loud. It is turned into text and answered.' : ex.id === 'practice-asking' ? 'Say it out loud, as if you were talking to them.' : 'Talk it through out loud: what happened, and what you think went wrong.'}</p>
            <VoicePractice key={round} ex={ex} busy={busy} onSubmit={(words, facts) => send(voiceCoachMessage(ex, words, facts, context))} />
          </>}
          {mode === 'write' && <form className="stack" onSubmit={ask}>
            {ex.fields.map((f) => (
              <label key={f.id}>{f.label}
                <textarea rows={f.rows} value={answers[f.id] ?? ''} placeholder={f.placeholder} onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })} />
              </label>
            ))}
            {talk && <p className={`small talk-length ${talk.verdict}`}>{talk.words} words · about {talk.seconds} seconds out loud{talk.verdict === 'short' ? ': add a little more' : talk.verdict === 'long' ? ': try to trim it' : ': a good length'}</p>}
            {talk && <ReadAloudTimer />}
            <div className="actions">
              <button className="primary" disabled={!answered(ex, answers) || busy}>{busy ? (asking ? 'Writing your answer…' : 'Writing your summary…') : asking ? 'Get my answer' : 'Get my summary'}</button>
              {!answered(ex, answers) && <span className="hint small">Write a little more first.</span>}
            </div>
          </form>}
          {error && <p className="form-error" role="alert">{error}</p>}
        </>}
        {summary && (
          <div className="feedback">
            <strong className="small summary-title">{asking ? 'Your answer' : 'Your summary'}</strong>
            <Message role="tutor" text={summary} />
            {earned && <p className="banner earned" role="status">New skill: <strong>{ex.canDo}</strong> ✓</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="actions">
              {done && <button onClick={copy}>{copied ? 'Copied ✓' : asking ? 'Copy answer' : 'Copy summary'}</button>}
              <button onClick={startOver}>{asking ? 'Ask another question' : 'Start a new one'}</button>
              <button className="link" onClick={onBack}>Back to all life skills</button>
            </div>
          </div>
        )}
        {ex.id === 'comeback-plan' && done && (
          <div className="schedule-step">
            <strong className="small">Put a step from your plan in Study Mate</strong>
            {scheduled ? <p className="small" role="status">Added to your assignments on the Today tab.</p> : (
              <div className="fields">
                <label>Step<input value={step} onChange={(e) => setStep(e.target.value)} placeholder="e.g. 10 practice questions" maxLength={120} /></label>
                <label>Do it by<input type="date" min={dateKey()} value={due} onChange={(e) => setDue(e.target.value)} /></label>
                <button className="end" disabled={!step.trim()} onClick={() => { onSchedule({ cls: '', title: `Comeback step: ${step.trim()}`, kind: 'homework', due, difficulty: 'easy', minutes: 10 }); setScheduled(true) }}>Add to my plan</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

// A 60-second timer to read the talk aloud against. Nothing is recorded.
function ReadAloudTimer() {
  const [left, setLeft] = useState(null)
  useEffect(() => {
    if (left == null || left <= 0) return
    const t = setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return (
    <div className="read-aloud small">
      {left == null ? <button type="button" onClick={() => setLeft(60)}>Read it aloud with a 60-second timer</button>
        : left > 0 ? <><span className="timer" role="timer">{left}s</span><button type="button" onClick={() => setLeft(null)}>Stop</button></>
          : <><span role="status">Time! Did you finish?</span><button type="button" onClick={() => setLeft(60)}>Again</button></>}
      <span className="hint"> Nothing is recorded.</span>
    </div>
  )
}
