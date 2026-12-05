import { useEffect, useRef, useState } from 'react'
import Message from './Message.jsx'
import { dateKey, newSessionId } from './storage.js'
import { addDays } from './plan/dates.js'
import { isOutOfSyllabus } from './curriculum.js'
import { EXERCISES, SKILLS, answered, canDo, coachMessage, exercise, finishRound, record, talkLength, voiceCoachMessage } from './lifeSkills.js'
import VoicePractice from './VoicePractice.jsx'

const STEPS = ['Read the situation', 'Practice a response', 'Get one suggestion', 'Try again']

// Life skills: practise speaking up, handling setbacks and taking responsibility, in short school situations.
export default function LifeSkillsView({ progress = {}, setProgress, focus, coach, onSchedule, level }) {
  const [open, setOpen] = useState(() => (focus?.id && exercise(focus.id) ? { id: focus.id, context: focus.context ?? '' } : null))
  useEffect(() => { if (focus?.id && exercise(focus.id)) setOpen({ id: focus.id, context: focus.context ?? '' }) }, [focus?.at])
  if (open) return <Exercise key={`${open.id}-${focus?.at ?? ''}`} ex={exercise(open.id)} context={open.context} progress={progress} setProgress={setProgress} coach={coach} onSchedule={onSchedule} onBack={() => setOpen(null)} />
  const ready = new Set(EXERCISES.map((e) => e.skill))
  return (
    <div className="skills">
      <section className="box skills-intro">
        <h2>Life skills</h2>
        <p className="small">Practice speaking up, handling setbacks, working with others and taking responsibility, with short school situations. You write what you'd say or do, get one specific suggestion, then try again.</p>
        <p className="hint small">Text only: nothing is recorded. What you write goes to the AI tutor for feedback and isn't kept.{level.id === 'elem' ? ' These are made for grades 6 to 12; younger students can try them with a parent.' : ''}</p>
      </section>
      <section className="box">
        <h2>Skills I've practiced</h2>
        <ul className="can-do">
          {EXERCISES.map((e) => (
            <li key={e.id} className={canDo(progress, e.id) ? 'yes' : ''}>
              <span aria-hidden="true">{canDo(progress, e.id) ? '✓' : '○'}</span> {e.canDo}
              <small>{canDo(progress, e.id) ? ` · practiced ${progress[e.id].attempts} times` : progress[e.id]?.attempts ? ' · try again once more to earn it' : ' · not yet'}</small>
            </li>
          ))}
        </ul>
      </section>
      <div className="exercise-cards">
        {EXERCISES.map((e) => (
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
  const [attempt, setAttempt] = useState(1)
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [earned, setEarned] = useState(false)
  const [due, setDue] = useState(() => addDays(dateKey(), 1))
  const [scheduled, setScheduled] = useState(false)
  const [mode, setMode] = useState('write') // write | say
  const session = useRef(`skills-${ex.id}-${newSessionId()}`.slice(0, 80))
  const step = feedback ? (attempt > 1 ? 4 : 3) : mode === 'say' || answered(ex, answers) ? 2 : 1
  const talk = ex.id === 'one-minute-talk' ? talkLength(answers.talk ?? '') : null

  function ask(e) {
    e.preventDefault()
    if (answered(ex, answers) && !busy) send(coachMessage(ex, answers, attempt, context))
  }
  async function send(text) {
    setBusy(true); setError('')
    try {
      const reply = await coach(session.current, ex, text)
      setFeedback(reply)
      if (!isOutOfSyllabus(reply)) {
        const tried = record(progress, ex.id, dateKey())
        const next = attempt > 1 ? finishRound(tried, ex.id) : tried // a second try finishes a round
        setProgress(() => next)
        if (canDo(next, ex.id) && !canDo(progress, ex.id)) setEarned(true)
      }
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="skills">
      <button className="link back" onClick={onBack}>← All life skills</button>
      <section className="box exercise">
        <small className="skill-name">{SKILLS.find((s) => s.id === ex.skill).name}</small>
        <h2>{ex.title}</h2>
        <ol className="steps-bar" aria-label="Steps">
          {STEPS.map((s, i) => <li key={s} className={i + 1 < step ? 'done' : i + 1 === step ? 'now' : ''} aria-current={i + 1 === step ? 'step' : undefined}>{s}</li>)}
        </ol>
        <div className="situation"><strong>The situation</strong><p>{ex.situation}</p>{context && <p className="small"><strong>Your real situation:</strong> {context}</p>}</div>
        <details className="tips"><summary>Tips</summary><ul>{ex.tips.map((t) => <li key={t}>{t}</li>)}</ul></details>
        <div className="plan-tabs small-tabs practice-mode" role="group" aria-label="How to practice">
          <button type="button" className={mode === 'write' ? 'on' : ''} aria-pressed={mode === 'write'} onClick={() => setMode('write')}>✍️ Write it</button>
          <button type="button" className={mode === 'say' ? 'on' : ''} aria-pressed={mode === 'say'} onClick={() => setMode('say')}>🎙️ Say it out loud</button>
        </div>
        {mode === 'say' && !feedback && (
          <>
            <p className="small">{ex.id === 'one-minute-talk' ? 'Give your talk out loud, as if you were in front of the class. Aim for about one minute.' : ex.id === 'ask-teacher' ? 'Say it out loud, as if you were talking to your teacher at office hours.' : 'Talk it through out loud: what happened, one thing you can control, and your next step.'}</p>
            <VoicePractice key={attempt} ex={ex} busy={busy} onSubmit={(words, facts) => send(voiceCoachMessage(ex, words, facts, attempt, context))} />
            {error && <p className="form-error" role="alert">{error}</p>}
          </>
        )}
        {mode === 'write' && <form className="stack" onSubmit={ask}>
          {ex.fields.map((f) => (
            <label key={f.id}>{f.label}
              <textarea rows={f.rows} value={answers[f.id] ?? ''} placeholder={f.placeholder} onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })} />
            </label>
          ))}
          {talk && <p className={`small talk-length ${talk.verdict}`}>{talk.words} words · about {talk.seconds} seconds out loud{talk.verdict === 'short' ? ': add a little more' : talk.verdict === 'long' ? ': try to trim it' : ': a good length'}</p>}
          {talk && <ReadAloudTimer />}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="actions">
            <button className="primary" disabled={!answered(ex, answers) || busy}>{busy ? 'Getting a suggestion…' : attempt > 1 ? 'Get feedback on my new try' : 'Get one suggestion'}</button>
            {!answered(ex, answers) && <span className="hint small">Write a little more in {ex.fields.length > 1 ? 'each box' : 'the box'} first.</span>}
          </div>
        </form>}
        {feedback && (
          <div className="feedback">
            <Message role="tutor" text={feedback} />
            {earned && <p className="banner earned" role="status">New skill: <strong>{ex.canDo}</strong> ✓</p>}
            {!isOutOfSyllabus(feedback) && (
              <div className="actions">
                <button onClick={() => { setAttempt((n) => n + 1); setFeedback(''); setEarned(false) }}>Try again with that change</button>
                <button className="link" onClick={onBack}>I'm done for now</button>
              </div>
            )}
          </div>
        )}
        {ex.id === 'comeback-plan' && feedback && !isOutOfSyllabus(feedback) && (answers.step ?? '').trim() && (
          <div className="schedule-step">
            <strong className="small">Put your step in Study Mate</strong>
            {scheduled ? <p className="small" role="status">Added to your assignments on the Today tab.</p> : (
              <div className="fields">
                <label>Do it by<input type="date" min={dateKey()} value={due} onChange={(e) => setDue(e.target.value)} /></label>
                <button className="end" onClick={() => { onSchedule({ cls: '', title: `Comeback step: ${answers.step.trim().slice(0, 120)}`, kind: 'homework', due, difficulty: 'easy', minutes: 10 }); setScheduled(true) }}>Add to my plan</button>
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
