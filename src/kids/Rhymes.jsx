import { useEffect, useRef, useState } from 'react'
import { ACTIONS } from './actions.js'
import { LINE_PASS, lineScore } from './answers.js'
import { rhymesFor } from './content.js'
import { learn } from './quiz.js'
import { GROUPS } from './rhymes.js'
import { canKeepVoice, recordVoice } from './voice.js'
import MicButton from './MicButton.jsx'

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
// How long a child needs to say a line while doing its action.
const sayTime = (line) => 1400 + line.text.split(' ').length * 480
const TRIES = 2

// Rhymes and poems, in groups. Opening one starts a lesson where the teacher acts out every line.
export default function Rhymes({ kit, rhyme }) {
  const known = kit.kids.learned?.rhymes ?? [], list = rhymesFor(kit.grade)
  if (rhyme) return <Rhyme rhyme={rhyme} kit={kit} />
  return GROUPS.map((g) => ({ ...g, list: list.filter((r) => r.group === g.id) })).filter((g) => g.list.length).map((g) => (
    <section className="rhyme-group" key={g.id}>
      <h3>{g.emoji} {g.title}</h3>
      <div className="rhyme-list">
        {g.list.map((r) => (
          <button type="button" key={r.id} onClick={() => kit.go({ id: 'rhymes', rhyme: r.id })}>
            <span aria-hidden="true">{r.emoji}</span><strong>{r.title}</strong><small>{known.includes(r.id) ? '⭐ You said it all' : `${r.lines.length} lines`}</small>
          </button>
        ))}
      </div>
    </section>
  ))
}

function Rhyme({ rhyme, kit }) {
  const { lines } = rhyme
  const [at, setAt] = useState(0)
  const [mode, setMode] = useState('') // '' | watch | learn | record | play
  const [cue, setCue] = useState(null) // { text, kind }
  const [waiting, setWaiting] = useState(false) // the child may go on with “Next line”
  const [done, setDone] = useState([])
  const [mine, setMine] = useState(null) // the child's own recording: { url, marks }
  const now = useRef(kit); now.current = kit // a lesson runs for minutes: always use the latest sound settings
  const run = useRef(0), said = useRef([]), tape = useRef(null), player = useRef(null), skip = useRef(null), own = useRef(null)

  useEffect(() => {
    now.current.perform({ act: 'wave', pic: rhyme.emoji })
    now.current.say(`Let’s learn ${rhyme.title}! Watch me first, or learn it with me.`)
    return () => { halt(); if (own.current) URL.revokeObjectURL(own.current) }
  }, [])

  // Stops whatever is going on. Each activity checks its own number after every step.
  function halt() {
    run.current++
    skip.current?.(); player.current?.pause(); player.current = null
    tape.current?.stop(); tape.current = null
    now.current.voice.stop(); now.current.ear.cancel()
  }
  function begin(name) { halt(); setMode(name); setCue(null); const id = run.current; return () => run.current === id }
  function end() { setMode(''); setCue(null); setAt(0); now.current.perform(null) }
  function stop() { halt(); end() }

  // The teacher says a line and acts it out. With the sound off, the action still gets its time.
  async function show(i) {
    const line = lines[i]
    setAt(i); now.current.perform(line)
    const spoken = await Promise.all([now.current.say(line.text, line.spoken), pause(900)])
    return spoken[0]
  }
  // Waits for `ms`, or until "Next line" is tapped.
  const wait = (ms) => new Promise((resolve) => { const t = setTimeout(next, ms); function next() { clearTimeout(t); skip.current = null; setWaiting(false); resolve() } skip.current = next; setWaiting(true) })

  async function watch() {
    const live = begin('watch')
    for (let i = 0; i < lines.length; i++) {
      setCue({ text: ACTIONS[lines[i].act].cue })
      const spoken = await show(i)
      if (!live()) return
      if (!spoken) await pause(sayTime(lines[i]) - 900)
      if (!live()) return
    }
    end()
    now.current.say('Now you! Tap “Learn with me” and we will do it together.')
  }

  // A line was said well: give it a star. True when that was the last one missing.
  function star(i) {
    if (!said.current.includes(i)) said.current = [...said.current, i]
    setDone(said.current)
    if (said.current.length < lines.length) return false
    now.current.setKids((k) => learn(k, 'rhymes', rhyme.id))
    return true
  }

  // The lesson: watch the line, copy the action and say it. The microphone opens by itself.
  async function lesson() {
    const live = begin('learn')
    let listening = now.current.ear.supported, wholeRhyme = false
    now.current.onStudied()
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i], { cue: todo } = ACTIONS[line.act]
      for (let go = 1; go <= TRIES; go++) {
        setCue({ text: `👀 Watch: ${todo}` })
        const spoken = await show(i)
        if (!live()) return
        if (!spoken) await pause(sayTime(line) - 900)
        if (!live()) return
        setCue({ text: `⭐ Your turn! ${todo} and say it`, kind: 'turn' })
        if (i === 0) await now.current.say(`Your turn! ${todo}, and say it!`); else now.current.setBubble(`Your turn! “${line.text}”`)
        if (!live()) return
        if (!listening) { await wait(sayTime(line)); if (!live()) return; break }
        const r = await now.current.ear.listen({ seconds: Math.max(5, sayTime(line) / 1000 + 1) })
        if (!live()) return
        if (!r || r.error) { // no microphone: carry on, saying it together
          listening = false
          now.current.setBubble('I can’t hear you here, but let’s say it together!')
          await wait(sayTime(line)); if (!live()) return
          break
        }
        if (lineScore(r.guesses, line.text) >= LINE_PASS) {
          wholeRhyme = star(i); setCue({ text: '✨ Well done!' })
          if (i < lines.length - 1) await Promise.all([now.current.celebrate(), pause(1500)])
          break
        }
        setCue({ text: '💛 Good trying!' })
        if (go < TRIES) await Promise.all([pause(1500), now.current.encourage(r.guesses.length ? 'Good try! Let’s do that line again.' : 'Say it nice and loud! Let’s do it again.')])
        else await now.current.say('Good trying! Let’s go on.')
        if (!live()) return
      }
      if (!live()) return
    }
    end()
    if (wholeRhyme || said.current.length === lines.length) now.current.celebrate('You said the whole rhyme!', { big: true })
    else if (listening) now.current.celebrate('You finished the lesson! Say the lines without a star to win them all.')
    else now.current.celebrate('You finished the lesson!')
  }

  // The child performs the rhyme. The teacher shows each action without a sound, so only the child is recorded.
  async function record() {
    const live = begin('record')
    setCue({ text: '🎙️ Turning on the microphone…' })
    let mic
    try { mic = await recordVoice() } catch (e) { if (live()) { end(); now.current.setBubble(`${e.message} Ask a grown-up to help.`) } return }
    if (!live()) { mic.stop(); return }
    tape.current = mic
    const began = performance.now(), marks = []
    now.current.setBubble('You are the star! Read each line and do the action.')
    for (let i = 0; i < lines.length; i++) {
      marks.push((performance.now() - began) / 1000)
      setAt(i); setCue({ text: `🔴 ${ACTIONS[lines[i].act].cue} and say it`, kind: 'rec' }); now.current.perform(lines[i])
      await wait(sayTime(lines[i]) + 900)
      if (!live()) return
    }
    tape.current = null
    const url = await mic.stop()
    if (!live()) { if (url) URL.revokeObjectURL(url); return }
    if (!url) { end(); now.current.setBubble('I did not catch any sound. Let’s try again.'); return }
    if (own.current) URL.revokeObjectURL(own.current)
    own.current = url
    const made = { url, marks }
    setMine(made)
    await now.current.say('Wonderful! Now let’s listen to you!')
    if (live()) playMine(made)
  }

  // Plays the child's voice while the teacher acts it out with them.
  async function playMine(rec) {
    const live = begin('play')
    const sound = new Audio(rec.url)
    player.current = sound
    let line = -1
    const follow = () => {
      const i = Math.max(0, rec.marks.findLastIndex((m) => m <= sound.currentTime + 0.1))
      if (i !== line && live()) { line = i; setAt(i); setCue({ text: '🎧 This is your voice!' }); now.current.perform({ ...lines[i], sings: true }) }
    }
    sound.ontimeupdate = follow
    now.current.setBubble('This is you! You sound great!')
    follow()
    const ok = await new Promise((resolve) => { sound.onended = () => resolve(true); sound.onerror = () => resolve(false); sound.onpause = () => { if (!sound.ended) resolve(false) }; sound.play().catch(() => resolve(false)) })
    if (!live()) return
    player.current = null
    end()
    if (ok) now.current.celebrate('You are a rhyme star!', { big: true })
    else now.current.setBubble('That could not be played. Tap “Hear my voice” to try again.')
  }

  async function choose(i) { const live = begin(''); await show(i); if (live()) setCue({ text: ACTIONS[lines[i].act].cue }) }
  // One line on its own, with the microphone button.
  function check(guesses) {
    const line = lines[at]
    if (lineScore(guesses, line.text) < LINE_PASS) return kit.encourage(`Good try! Listen again: ${line.spoken}`)
    const whole = star(at)
    kit.onStudied()
    if (whole) return kit.celebrate('You said the whole rhyme!', { big: true })
    const left = lines.findIndex((_, i) => !said.current.includes(i))
    setAt(left); setCue({ text: ACTIONS[lines[left].act].cue })
    kit.celebrate(`Now the next line: ${lines[left].spoken}`)
  }

  return (
    <>
      <div className="kids-actions">
        {mode ? <button type="button" onClick={stop}>⏹ Stop</button> : <>
          <button type="button" onClick={watch}>👀 Watch me</button>
          <button type="button" className="primary" onClick={lesson}>🌟 Learn with me</button>
          {canKeepVoice && <button type="button" onClick={record}>🎙️ Record my voice</button>}
          {mine && <button type="button" onClick={() => playMine(mine)}>🎧 Hear my voice</button>}
        </>}
        {mode && waiting && <button type="button" className="primary" onClick={() => skip.current?.()}>Next line →</button>}
        {mode === 'learn' && kit.ear.state === 'listening' && <button type="button" className="kids-mic listening" onClick={kit.ear.finish}>👂 I am listening…</button>}
      </div>
      {cue && <p className={`kids-cue ${cue.kind ?? ''}`} role="status">{cue.text}</p>}
      <div className="rhyme">
        <h3>{rhyme.emoji} {rhyme.title}</h3>
        <ol>{lines.map((l, i) => <li key={i}><button type="button" className={`${i === at ? 'now' : ''}${done.includes(i) ? ' said' : ''}`} aria-current={i === at} onClick={() => choose(i)}>{l.text}{done.includes(i) && <span aria-label="said"> ⭐</span>}</button></li>)}</ol>
      </div>
      {!mode && <div className="kids-actions"><MicButton kit={kit} onHeard={check} label="Say this line" seconds={9} /></div>}
      <div className="kids-actions">
        <button type="button" className="kids-next" onClick={() => kit.go({ id: 'rhymes' })}>← More rhymes</button>
        <button type="button" className="kids-next" onClick={() => kit.go({ id: 'ask', question: `What is the rhyme “${rhyme.title}” about?`, about: lines.map((l) => l.text).join(' ') })}>💬 Ask Teacher Sora about it</button>
        <button type="button" className="kids-next" onClick={() => kit.go({ id: 'quiz', topic: 'rhymes' })}>Rhyming quiz →</button>
      </div>
    </>
  )
}
