import { useEffect, useRef, useState } from 'react'
import { gradeLabel } from '../curriculum.js'
import { plainSpeech, sentences } from './answers.js'
import MicButton from './MicButton.jsx'

// `first` and `about`: a question to start with, and the rhyme it is about.
// Ask a question out loud: the AI tutor answers in a few simple sentences and Teacher Sora reads them.
export default function AskTeacher({ kit, starters = [], first = '', about, askTutor, blocked, onPro }) {
  const [question, setQuestion] = useState(first)
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const alive = useRef(true), run = useRef(0)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  // One sentence at a time: some browsers stop in the middle of a long text.
  async function read(text) {
    const mine = ++run.current
    for (const s of sentences(text)) if (!(await kit.say(s)) || !alive.current || run.current !== mine) return
  }
  async function ask(text) {
    const q = text.trim()
    if (!q || busy || blocked) return
    run.current++
    setQuestion(q); setAnswer(''); setError(''); setBusy(true); kit.say('Great question! Let me think.')
    try {
      const reply = plainSpeech(await askTutor(`${q}${about && q === first ? `\n\nThe rhyme: ${about}` : ''}\n\nAnswer for a child in ${gradeLabel(kit.grade)}, in 2 to 4 short, simple, friendly sentences. Your answer is read aloud, so use plain words only: no lists, headings, tables or symbols, and no question at the end.`))
      if (!alive.current) return
      setAnswer(reply); read(reply)
    } catch (e) { if (alive.current) { setError(e.message); kit.say('Oh no, I could not answer that. Please try again.') } }
    if (alive.current) setBusy(false)
  }
  return (
    <>
      {blocked && <div className="banner"><span>Today's free tutor questions are used up. The cards, rhymes and quizzes still work.</span> <button type="button" onClick={onPro}>Get Applettek Pro</button></div>}
      <form className="ask-form" onSubmit={(e) => { e.preventDefault(); ask(question) }}>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} aria-label="My question" placeholder="Why is the sky blue?" maxLength={200} />
        <button className="primary" disabled={!question.trim() || busy || blocked}>Ask</button>
      </form>
      <div className="kids-actions"><MicButton kit={kit} onHeard={(g) => ask(g[0])} label="Ask out loud" seconds={9} disabled={busy || blocked} /></div>
      {busy && <p className="ask-answer" role="status">Teacher Sora is thinking…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {answer && <div className="ask-answer"><p>{answer}</p><button type="button" onClick={() => read(answer)}>🔊 Hear it again</button></div>}
      {!answer && !busy && <div className="ask-ideas">{[...starters, 'Why do fruits have seeds?', 'How are rainbows made?'].map((s) => <button type="button" key={s} disabled={blocked} onClick={() => ask(s)}>{s}</button>)}</div>}
      <p className="hint small">Teacher Sora is an AI and can make mistakes. Each question counts as one tutor question.</p>
    </>
  )
}
