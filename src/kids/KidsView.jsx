import { useEffect, useRef, useState } from 'react'
import { gradeLabel } from '../curriculum.js'
import { DECKS, PRAISE, TRY_AGAIN, aloud, deckCards, rhymesFor } from './content.js'
import { LESSONS, nextLesson } from './lessons.js'
import { RHYMES } from './rhymes.js'
import { TOPICS, guessMax } from './quiz.js'
import { chime, useEar, useVoice } from './voice.js'
import Friend, { FRIENDS } from './Friends.jsx'
import Sparkles from './Sparkles.jsx'
import FlashCards from './FlashCards.jsx'
import Rhymes from './Rhymes.jsx'
import GuessNumber from './GuessNumber.jsx'
import KidsQuiz from './KidsQuiz.jsx'
import KidsClass from './KidsClass.jsx'
import AskTeacher from './AskTeacher.jsx'
import './kids.css'

const any = (list) => list[Math.floor(Math.random() * list.length)]

// Kids Zone, for Kindergarten to Grade 5: anime friends teach colors, fruits, numbers and rhymes out loud,
// listen to the child say them, and celebrate each right answer. `kids` / `setKids(fn)`: their saved stars.
export default function KidsView({ level, kids = {}, setKids, askTutor, blocked, onPro, onStudied }) {
  const grade = level.grade
  const [page, setPage] = useState({ id: 'home' })
  const [bubble, setBubble] = useState('')
  const [burst, setBurst] = useState(null)
  const [mood, setMood] = useState('') // cheer or think, for a moment
  const [act, setAct] = useState(null) // what the teacher is acting out: { act, pic }
  const voice = useVoice(), ear = useEar()
  const moodTimer = useRef(0)
  useEffect(() => () => clearTimeout(moodTimer.current), [])

  const rhyme = page.id === 'rhymes' && page.rhyme ? RHYMES.find((r) => r.id === page.rhyme) : null
  const friend = rhyme ? rhyme.friend : page.id === 'cards' ? DECKS.find((d) => d.id === page.deck).friend : page.id === 'quiz' ? TOPICS.find((t) => t.id === page.topic).friend
    : { rhymes: 'hana', guess: 'kai', ask: 'sora' }[page.id] ?? 'sora'

  function feel(name, ms) { clearTimeout(moodTimer.current); setMood(name); moodTimer.current = setTimeout(() => { setMood(''); setBurst(null) }, ms) }
  // The teacher says something, in a speech bubble and out loud.
  function say(text, spoken = text) { setBubble(text); return voice.speak(aloud(spoken), FRIENDS[friend]) }
  function celebrate(text = '', { big = false } = {}) {
    setBurst({ at: Date.now(), big }); feel('cheer', big ? 4200 : 2600)
    if (!voice.muted) chime(big)
    return say(`${any(PRAISE)} ${text}`.trim())
  }
  function encourage(text = any(TRY_AGAIN)) { feel('think', 2200); return say(text) }
  // The teacher acts something out until the next call; perform(null) stops.
  function perform(next) { setMood(''); setAct(next) }
  // Listens to the child. Gives the possible words heard, or null if there is nothing to check.
  async function hear(seconds) {
    voice.stop()
    const r = await ear.listen({ seconds })
    if (!r) return null
    if (r.error) { setBubble(r.error); return null }
    if (!r.guesses.length) { encourage('I could not hear you. Tap the microphone and say it nice and loud!'); return null }
    return r.guesses
  }
  function go(next) { voice.stop(); ear.cancel(); clearTimeout(moodTimer.current); setMood(''); setBurst(null); setBubble(''); setAct(null); setPage(next) }

  const kit = { grade, kids, setKids, voice, ear, say, hear, celebrate, encourage, perform, setBubble, onStudied, go }
  const now = ear.state === 'listening' ? 'listen' : mood || (voice.talking || act?.sings ? 'talk' : ear.state === 'thinking' ? 'think' : 'happy')
  const home = page.id === 'home'

  return (
    <div className="kids">
      <div className="kids-bar">
        {home ? <strong className="kids-title">Kids Zone <small>{gradeLabel(grade)}</small></strong>
          : <button type="button" onClick={() => go({ id: 'home' })}>← All games</button>}
        <span className="kids-tools">
          <span className="kids-stars" aria-label={`${kids.stars ?? 0} stars`}>⭐ {kids.stars ?? 0}</span>
          {voice.supported && !voice.muted && <button type="button" onClick={voice.toggleChild} title="Change the voice" aria-label={voice.child ? 'Child voice' : 'Teacher voice'}>{voice.child ? '🧒' : '👩‍🏫'}<span className="word"> {voice.child ? 'Child voice' : 'Teacher voice'}</span></button>}
          {voice.supported && <button type="button" onClick={voice.toggleMuted} aria-pressed={voice.muted} aria-label={voice.muted ? 'Sound off' : 'Sound on'}>{voice.muted ? '🔇' : '🔊'}<span className="word"> {voice.muted ? 'Sound off' : 'Sound on'}</span></button>}
        </span>
      </div>

      {home ? <Home grade={grade} kids={kids} onGo={go} say={say} mood={now} bubble={bubble} /> : (
        <div className={`kids-stage${rhyme || page.lesson !== undefined ? ' acting' : ''}`}>
          <div className="kids-teacher">
            <div className="kids-actor"><Friend id={friend} mood={now} act={act?.act} label={FRIENDS[friend].name} />{act?.pic && <span key={act.pic} className="kids-pic" aria-hidden="true">{act.pic}</span>}</div>
            <p className="kids-bubble" aria-live="polite"><strong>{FRIENDS[friend].name}</strong>{bubble || FRIENDS[friend].hello}</p>
          </div>
          <div className="kids-play">
            {page.id === 'cards' && <FlashCards key={page.deck} deck={DECKS.find((d) => d.id === page.deck)} kit={kit} />}
            {page.id === 'rhymes' && <Rhymes key={page.rhyme ?? 'list'} rhyme={rhyme} kit={kit} />}
            {page.id === 'class' && <KidsClass key={page.lesson ?? 'list'} lesson={page.lesson} kit={kit} />}
            {page.id === 'guess' && <GuessNumber kit={kit} />}
            {page.id === 'quiz' && <KidsQuiz key={page.topic} topic={page.topic} kit={kit} />}
            {page.id === 'ask' && <AskTeacher kit={kit} first={page.question} about={page.about} starters={level.starters} askTutor={askTutor} blocked={blocked} onPro={onPro} />}
          </div>
        </div>
      )}
      <Sparkles burst={burst} />
    </div>
  )
}

function Home({ grade, kids, onGo, say, mood, bubble }) {
  const known = (id) => kids.learned?.[id]?.length ?? 0
  const decks = (group) => DECKS.filter((d) => d.group === group).map((d) => { const cards = deckCards(d.id, grade); return { friend: d.friend, title: d.cardsTitle, emoji: d.emoji, to: { id: 'cards', deck: d.id },
    text: `${cards.filter((c) => kids.learned?.[d.id]?.includes(c.id)).length} of ${cards.length} said` } })
  const young = grade === 'K', next = nextLesson(kids)
  const groups = [
    { title: 'Letters and numbers', tiles: decks('letters') },
    { title: 'Animals and birds', tiles: decks('animals') },
    { title: 'The world around me', tiles: decks('world') },
    { title: 'Good habits', tiles: [...decks('habits'), { friend: 'kai', title: 'Good or bad habit?', emoji: '👍', text: 'A choosing game', to: { id: 'quiz', topic: 'habits' } }] },
    { title: 'Sing, play and ask', tiles: [
      { friend: 'hana', title: 'Rhymes and poems', emoji: '🎵', text: `${rhymesFor(grade).length} to sing, act and say`, to: { id: 'rhymes' } },
      { friend: 'kai', title: 'Guess my number', emoji: '❓', text: `From 1 to ${guessMax(grade).toLocaleString('en-US')}`, to: { id: 'guess' } },
      { friend: 'sora', title: 'Ask Teacher Sora', emoji: '💬', text: 'Ask a question out loud', to: { id: 'ask' } },
      ...(young ? [] : [{ friend: 'sora', title: 'Kindergarten class', emoji: '🎒', text: `${known('class')} of ${LESSONS} lessons finished`, to: { id: 'class' } }]) ] },
  ]
  return (
    <>
      <section className="kids-hero">
        <div>
          <h2>Let's learn with our friends!</h2>
          <p>{bubble || 'Listen, say it out loud, and catch the sparkles when you get it right.'}</p>
          {young ? <div className="kids-hero-buttons">
            <button type="button" className="primary" onClick={() => onGo({ id: 'class', lesson: next })}>🎒 Start my class: lesson {next + 1}</button>
            <button type="button" onClick={() => onGo({ id: 'class' })}>All {LESSONS} lessons</button>
          </div> : <button type="button" className="primary" onClick={() => say('Hello! Pick a friend to play with. Listen, then say it out loud!')}>🔊 Say hello</button>}
        </div>
        <div className="kids-cast">{['riku', 'hana', 'sora', 'mimi', 'kai'].map((id) => <Friend key={id} id={id} mood={id === 'sora' ? mood : 'happy'} label={FRIENDS[id].name} />)}</div>
      </section>
      {groups.map((g) => <section key={g.title}>
        <h3 className="kids-sub">{g.title}</h3>
        <div className="kids-tiles">
          {g.tiles.map((t) => (
            <button type="button" key={t.title} className={`kids-tile for-${t.friend}`} onClick={() => onGo(t.to)}>
              <Friend id={t.friend} /><span><strong><span aria-hidden="true">{t.emoji} </span>{t.title}</strong><small>{t.text}</small></span>
            </button>
          ))}
        </div>
      </section>)}
      <h3 className="kids-sub">Quiz time</h3>
      <div className="kids-topics">
        {TOPICS.map((t) => { const b = kids.best?.[t.id]; return (
          <button type="button" key={t.id} onClick={() => onGo({ id: 'quiz', topic: t.id })}>
            <span aria-hidden="true">{t.emoji}</span><strong>{t.title}</strong><small>{b ? `Best: ${b.right} of ${b.total}` : 'Not played yet'}</small>
          </button>) })}
      </div>
      <p className="hint small kids-parents"><strong>For grown-ups:</strong> saying answers uses the microphone. The browser's speech service, or the Learnova tutor, turns the words into text; Learnova does not save the sound. “Record my voice” stays on this page and is gone when you leave the rhyme. Every answer can also be tapped.{DECKS.every((d) => known(d.id) === 0) ? ' Change the grade in “Your level” for easier or harder games.' : ''}</p>
    </>
  )
}

// The card on the dashboard that takes K-5 students to the Kids Zone.
export function KidsBanner({ onOpen }) {
  return (
    <button type="button" className="kids-banner" onClick={onOpen}>
      <Friend id="hana" /><Friend id="kai" />
      <span><strong>Play in the Kids Zone</strong><small>Letters, numbers, animals, rhymes and quizzes you answer out loud</small></span>
    </button>
  )
}
