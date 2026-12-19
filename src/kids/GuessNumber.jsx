import { useEffect, useState } from 'react'
import { numberWords } from './content.js'
import { parseNumber } from './answers.js'
import { addStars, guessMax, judgeGuess, newSecret } from './quiz.js'
import MicButton from './MicButton.jsx'

const TILES = 20 // few enough numbers to show as cards

// Guess my number: Kai hides a number, and each guess gets a "bigger" or "smaller" clue.
export default function GuessNumber({ kit }) {
  const max = guessMax(kit.grade)
  const fresh = () => ({ secret: newSecret(kit.grade), low: 1, high: max, tries: 0, won: false })
  const [game, setGame] = useState(fresh)
  const [typed, setTyped] = useState('')
  const hello = () => kit.say(`I hid a number from one to ${numberWords(max)}. Can you guess it?`)
  useEffect(() => { hello() }, [])

  function guess(n) {
    if (game.won) return
    if (n === null || n < 1 || n > max) return kit.encourage(`Say a number from one to ${numberWords(max)}.`)
    const r = judgeGuess(n, game.secret, game.low, game.high), tries = game.tries + 1
    setGame({ ...game, low: r.low, high: r.high, won: r.won, tries }); setTyped('')
    if (!r.won) return kit.say(`Good guess! ${r.hint}`)
    kit.setKids((k) => addStars(k, 1)); kit.onStudied()
    kit.celebrate(`My number was ${numberWords(n)}! You got it in ${numberWords(tries)} ${tries === 1 ? 'try' : 'tries'}.`, { big: true })
  }
  const start = max <= TILES ? 1 : game.low, end = max <= TILES ? max : game.high
  const small = end - start < TILES
  return (
    <>
      <div className={`mystery${game.won ? ' won' : ''}`} aria-live="polite"><b>{game.won ? game.secret.toLocaleString('en-US') : '?'}</b>
        <span>{game.won ? `You found it in ${game.tries} ${game.tries === 1 ? 'try' : 'tries'}!` : `It is from ${game.low.toLocaleString('en-US')} to ${game.high.toLocaleString('en-US')}`}</span></div>
      {!game.won && (small
        ? <div className="number-tiles">{Array.from({ length: end - start + 1 }, (_, i) => start + i).map((n) => <button type="button" key={n} disabled={n < game.low || n > game.high} onClick={() => guess(n)}>{n}</button>)}</div>
        : <form className="number-form" onSubmit={(e) => { e.preventDefault(); guess(parseNumber(typed)) }}>
          <input inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="My guess" placeholder="My guess" maxLength={6} /><button className="primary" disabled={!typed.trim()}>Guess</button></form>)}
      <div className="kids-actions">
        {game.won ? <button type="button" className="primary" onClick={() => { setGame(fresh()); hello() }}>Play again</button>
          : <MicButton kit={kit} onHeard={(g) => guess(g.map(parseNumber).find((n) => n !== null) ?? null)} label="Say my guess" />}
      </div>
      <button type="button" className="kids-next" onClick={() => kit.go({ id: 'quiz', topic: 'numbers' })}>Take the numbers quiz →</button>
    </>
  )
}
