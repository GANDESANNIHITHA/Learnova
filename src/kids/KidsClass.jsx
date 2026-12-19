import { useEffect, useRef, useState } from 'react'
import { saidItem } from './answers.js'
import { cap, deckCards, nameAloud, teachLine } from './content.js'
import { CardArt, cardTitle } from './FlashCards.jsx'
import { ALL_LESSONS, LESSONS, nextLesson } from './lessons.js'
import { learn } from './quiz.js'

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const TRIES = 2, READ = 3200, SAY = 3500 // ms: to read a card when there is no sound, and to say it when there is no microphone

// The kindergarten class: the list of lessons, or one lesson led by the teacher's voice from start to end.
export default function KidsClass({ kit, lesson }) {
  if (lesson !== undefined) return <Lesson lesson={ALL_LESSONS[lesson]} at={lesson} kit={kit} />
  const done = kit.kids.learned?.class ?? [], next = nextLesson(kit.kids)
  return (
    <>
      <p className="kids-cue">{done.length ? `${done.length} of ${LESSONS} lessons finished` : 'Start with lesson 1. I will talk to you all the way!'}</p>
      <button type="button" className="primary" onClick={() => kit.go({ id: 'class', lesson: next })}>▶ Start lesson {next + 1}</button>
      <div className="class-list">
        {ALL_LESSONS.map((l, i) => <button type="button" key={l.id} className={i === next ? 'now' : ''} onClick={() => kit.go({ id: 'class', lesson: i })} aria-label={`Lesson ${l.number}, letter ${l.title[0]}${done.includes(l.id) ? ', finished' : ''}`}>
          <small>{done.includes(l.id) ? '⭐' : l.number}</small><b>{l.title}</b><span aria-hidden="true">{l.emoji}</span></button>)}
      </div>
    </>
  )
}

function Lesson({ lesson, at: number, kit }) {
  const { steps } = lesson
  const [at, setAt] = useState(0)
  const [state, setState] = useState('ready') // ready | running | finished
  const [cue, setCue] = useState(null) // { text, turn }
  const [waiting, setWaiting] = useState(false)
  const [said, setSaid] = useState([]) // steps answered well
  const now = useRef(kit); now.current = kit // a lesson runs for minutes: always use the latest sound settings
  const run = useRef(0), skip = useRef(null)
  const { card, deck } = steps[at]

  useEffect(() => {
    now.current.perform({ act: 'wave', pic: lesson.emoji })
    now.current.say(`Welcome to lesson ${lesson.number}! Tap Start, and we will learn together.`)
    return halt
  }, [])

  function halt() { run.current++; skip.current?.(); now.current.voice.stop(); now.current.ear.cancel() }
  function stop() { halt(); setState('ready'); setCue(null); now.current.perform(null) }
  // Waits for `ms`, or until "Next" is tapped.
  const wait = (ms) => new Promise((resolve) => { const t = setTimeout(next, ms); function next() { clearTimeout(t); skip.current = null; setWaiting(false); resolve() } skip.current = next; setWaiting(true) })

  // Teaches each card by voice, from card `from`: the teacher says it, the microphone opens, and the child's answer is checked.
  async function teach(from) {
    halt()
    const id = run.current, live = () => run.current === id
    let listening = now.current.ear.supported
    setState('running'); now.current.onStudied()
    for (let i = from; i < steps.length; i++) {
      const { card: c, deck: d } = steps[i]
      setAt(i)
      for (let go = 1; go <= TRIES; go++) {
        setCue({ text: '👂 Listen and look' }); now.current.perform({ act: c.act ?? d.act })
        const spoken = await now.current.say(go === 1 ? teachLine(d.id, c) : `Listen: ${nameAloud(c)}. Now you say it!`)
        if (!live()) return
        if (!spoken) { await pause(READ); if (!live()) return }
        setCue({ text: `⭐ Your turn! Say “${c.letter ? `letter ${c.name}` : c.name}”`, turn: true })
        if (!listening) { await wait(SAY); if (!live()) return; break }
        const r = await now.current.ear.listen({ seconds: 6 })
        if (!live()) return
        if (!r || r.error) { // no microphone: carry on, saying it together
          listening = false
          now.current.setBubble('I can’t hear you here, but let’s say it together!')
          await wait(SAY); if (!live()) return
          break
        }
        if (saidItem(r.guesses, c, deckCards(d.id, now.current.grade))) {
          setCue({ text: '✨ Well done!' }); setSaid((s) => [...new Set([...s, i])])
          now.current.setKids((k) => learn(k, d.id, c.id))
          await Promise.all([now.current.celebrate(`${cap(nameAloud(c))}!`), pause(1500)])
          if (!live()) return
          break
        }
        setCue({ text: '💛 Good trying!' })
        await Promise.all([pause(1300), go < TRIES ? now.current.encourage(r.guesses.length ? 'Good try! Let’s do it again.' : 'Say it nice and loud!') : now.current.say('Good trying! Let’s go on.')])
        if (!live()) return
      }
    }
    setState('finished'); setCue(null); now.current.perform(null)
    now.current.setKids((k) => learn(k, 'class', lesson.id))
    now.current.celebrate(`You finished lesson ${lesson.number}!`, { big: true })
  }

  if (state === 'finished') return (
    <div className="quiz-end">
      <h3>Lesson {lesson.number} finished!</h3>
      <p>You learned letter {lesson.title[0]} and {steps.length - 2} more things.{said.length > 0 && ` You said ${said.length} of ${steps.length} out loud!`}</p>
      <div className="kids-actions">
        {lesson.rhymes.map((r) => <button type="button" key={r.id} onClick={() => kit.go({ id: 'rhymes', rhyme: r.id })}>{r.emoji} Sing: {r.title}</button>)}
        {number + 1 < LESSONS && <button type="button" className="primary" onClick={() => kit.go({ id: 'class', lesson: number + 1 })}>Next lesson →</button>}
      </div>
      <button type="button" className="kids-next" onClick={() => kit.go({ id: 'class' })}>← All lessons</button>
    </div>
  )
  return (
    <>
      <div className="quiz-top"><strong>Lesson {lesson.number}: {lesson.title}</strong><span>{deck.title}</span></div>
      <progress className="class-progress" max={steps.length} value={at + (state === 'running' ? 1 : 0)} aria-label={`Card ${at + 1} of ${steps.length}`} />
      <div className="quiz-card class-card"><CardArt card={card} /><p>{cardTitle(card)}</p></div>
      {cue && <p className={`kids-cue${cue.turn ? ' turn' : ''}`} role="status">{cue.text}</p>}
      <div className="kids-actions">
        {state === 'ready' ? <button type="button" className="primary" onClick={() => teach(at)}>{at ? '▶ Carry on' : '▶ Start'}</button> : <button type="button" onClick={stop}>⏸ Pause</button>}
        {state === 'ready' && at > 0 && <button type="button" onClick={() => teach(0)}>Start again</button>}
        {state === 'running' && waiting && <button type="button" className="primary" onClick={() => skip.current?.()}>Next →</button>}
        {state === 'running' && kit.ear.state === 'listening' && <button type="button" className="kids-mic listening" onClick={kit.ear.finish}>👂 I am listening…</button>}
      </div>
      {state === 'ready' && <button type="button" className="kids-next" onClick={() => kit.go({ id: 'class' })}>← All lessons</button>}
    </>
  )
}
