import { useEffect, useState } from 'react'
import { gradeNumber, nameAloud } from './content.js'
import { saidItem } from './answers.js'
import { TOPICS, addStars, label, makeQuiz, reveal, saveScore } from './quiz.js'
import { CardArt } from './FlashCards.jsx'
import MicButton from './MicButton.jsx'

function Picture({ show }) {
  if (show.kind === 'count') return <span className="quiz-count" aria-label="Things to count">{Array.from({ length: show.n }, (_, i) => <span key={i}>{show.emoji}</span>)}</span>
  if (show.kind === 'sum' || show.kind === 'word') return <span className="quiz-big">{show.text}</span>
  if (show.kind === 'letter') return <span className="card-letter">{show.text}</span>
  if (show.kind === 'riddle') return <span className="quiz-big" aria-hidden="true">🕵️ ?</span>
  return <CardArt card={show.card} />
}

// A short quiz answered out loud or by tapping. Two tries for each question, then the teacher tells the answer.
export default function KidsQuiz({ topic, kit }) {
  const [quiz, setQuiz] = useState(() => makeQuiz(topic, kit.grade))
  const [at, setAt] = useState(0)
  const [misses, setMisses] = useState([]) // ids of wrong answers tapped or said for this question
  const [tries, setTries] = useState(0)
  const [state, setState] = useState('asking') // asking | right | told | finished
  const [score, setScore] = useState(0)
  const q = quiz[at]
  const open = state === 'asking'
  const ask = () => {
    const names = q.options.map(nameAloud)
    const readOut = q.sayOptions ?? gradeNumber(kit.grade) < 2 // the youngest hear the answers too
    return kit.say(q.text, readOut ? `${q.say} Is it ${names.slice(0, -1).join(', ')}, or ${names.at(-1)}?` : q.say)
  }
  useEffect(() => { ask() }, [at, quiz])

  function answer(isRight, option) {
    if (!open) return
    kit.ear.cancel()
    if (isRight) {
      if (tries === 0) setScore(score + 1)
      setState('right')
      return kit.celebrate(`${reveal(q)}`)
    }
    if (option) setMisses([...misses, option.id])
    setTries(tries + 1)
    if (tries >= 1) { setState('told'); return kit.encourage(`Nice try! ${reveal(q)} You will know it next time.`) }
    kit.encourage()
  }
  function heard(guesses) {
    const isRight = saidItem(guesses, q.answer, q.options)
    answer(isRight, isRight ? null : q.options.find((o) => o.id !== q.answer.id && saidItem(guesses, o, q.options)))
  }
  function next() {
    kit.ear.cancel()
    if (at + 1 < quiz.length) { setAt(at + 1); setMisses([]); setTries(0); setState('asking'); return }
    setState('finished')
    kit.setKids((k) => addStars(saveScore(k, topic, score, quiz.length), score)); kit.onStudied()
    const text = `You got ${score} out of ${quiz.length} on the first try!`
    if (score / quiz.length >= 0.6) kit.celebrate(text, { big: true }); else kit.say(`You finished the quiz! ${text} Let's play again and catch more stars.`)
  }
  function again() { setQuiz(makeQuiz(topic, kit.grade)); setAt(0); setMisses([]); setTries(0); setScore(0); setState('asking') }

  if (state === 'finished') return (
    <div className="quiz-end">
      <h3>Quiz finished!</h3>
      <p className="quiz-stars" aria-label={`${score} of ${quiz.length} stars`}>{quiz.map((_, i) => <span key={i} className={i < score ? 'on' : ''}>★</span>)}</p>
      <p>{score} of {quiz.length} right on the first try</p>
      <div className="kids-actions"><button type="button" className="primary" onClick={again}>Play again</button><button type="button" onClick={() => kit.go({ id: 'home' })}>More games</button></div>
    </div>
  )
  return (
    <>
      <div className="quiz-top"><strong>{TOPICS.find((t) => t.id === topic).title} quiz</strong><span>Question {at + 1} of {quiz.length}</span></div>
      <div className="quiz-card"><Picture show={q.show} /><p>{q.text}</p></div>
      <div className="quiz-options">
        {q.options.map((o) => {
          const isAnswer = !open && o.id === q.answer.id
          return <button type="button" key={o.id} disabled={!open || misses.includes(o.id)} className={`${isAnswer ? 'right' : ''}${misses.includes(o.id) ? ' miss' : ''}`} onClick={() => answer(o.id === q.answer.id, o)}>
            {(q.show.kind === 'riddle' || q.topic === 'habits') && <span className="option-art"><CardArt card={o} /></span>}<span className={o.letter ? 'option-letter' : undefined}>{label(o)}</span></button>
        })}
      </div>
      <div className="kids-actions">
        {open ? <><button type="button" onClick={ask}>🔊 Hear it again</button><MicButton kit={kit} onHeard={heard} label="Say the answer" /></>
          : <button type="button" className="primary" onClick={next}>{at + 1 < quiz.length ? 'Next question' : 'See my stars'}</button>}
      </div>
    </>
  )
}
