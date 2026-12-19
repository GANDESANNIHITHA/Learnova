import { useEffect, useState } from 'react'
import { GROUP, cap, cardGroups, deckCards, nameAloud, teachLine } from './content.js'
import { saidItem } from './answers.js'
import { learn } from './quiz.js'
import MicButton from './MicButton.jsx'
import Drawing from './Drawings.jsx'

// The picture on a card: a splash of color, a number with dots to count, an emoji or a drawing.
export function CardArt({ card }) {
  if (card.hex) return (
    <span className="card-color">
      <svg viewBox="0 0 120 110" aria-hidden="true"><path d="M60 8 Q84 -2 94 20 Q120 26 110 52 Q122 78 94 84 Q84 110 58 98 Q30 112 24 84 Q-2 74 12 50 Q2 22 30 22 Q38 0 60 8 Z" fill={card.hex} stroke={card.id === 'white' ? '#c9cfdd' : '#0000001f'} strokeWidth="2" /><path d="M34 32 Q42 20 56 20" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".45" /></svg>
    </span>)
  if (card.number !== undefined) return (
    <span className="card-number"><b>{card.number.toLocaleString('en-US')}</b>
      {card.number <= 100 && <span className={`card-dots${card.number > 20 ? ' tens' : ''}`} aria-hidden="true">{Array.from({ length: card.number }, (_, i) => <i key={i} />)}</span>}</span>)
  if (card.letter) return <span className="card-letter">{card.name}</span>
  if (card.habit) return <span className="card-emoji card-habit" aria-hidden="true">{card.emoji}<i>{card.habit === 'good' ? '✅' : '❌'}</i></span>
  return card.emoji ? <span className="card-emoji" aria-hidden="true">{card.emoji}</span> : <Drawing id={card.id} />
}

// The words under the picture. A letter shows a word that uses it.
export const cardTitle = (card) => (card.letter ? `${card.emoji} ${card.word}` : card.name)

// Flash cards for one deck. Learn: the teacher says the name and the child repeats it. Guess: the name stays hidden.
export default function FlashCards({ deck, kit }) {
  const cards = deckCards(deck.id, kit.grade)
  const known = kit.kids.learned?.[deck.id] ?? []
  const [at, setAt] = useState(() => Math.max(0, cards.findIndex((c) => !known.includes(c.id)))) // carry on where they stopped
  const [guessing, setGuessing] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [right, setRight] = useState(false)
  const card = cards[at], groups = cardGroups(deck.id, cards), group = groups[Math.floor(at / GROUP)]
  const hear = () => kit.say(guessing && !right ? deck.ask : teachLine(deck.id, card))

  useEffect(() => { hear() }, [at, guessing])
  function show(i) { kit.ear.cancel(); setAt((i + cards.length) % cards.length); setFlipped(false); setRight(false) }
  function check(guesses) {
    if (!saidItem(guesses, card, cards)) return kit.encourage(guessing ? `Hmm, I heard “${guesses[0]}”. Try again, or turn the card over!` : `I heard “${guesses[0]}”. Say it with me: ${nameAloud(card)}!`)
    setRight(true)
    const all = !known.includes(card.id) && group.list.every((c) => c.id === card.id || known.includes(c.id))
    kit.setKids((k) => learn(k, deck.id, card.id))
    if (all) kit.onStudied()
    kit.celebrate(all ? `You said all ${group.list.length} cards!` : `${cap(nameAloud(card))}!`, { big: all })
  }
  function flip() { setFlipped(!flipped); if (!flipped) kit.say(`${cap(nameAloud(card))}. ${card.fact}`); else kit.voice.stop() }

  return (
    <>
      <div className="kids-switch" role="group" aria-label="How to play">
        <button type="button" aria-pressed={!guessing} className={guessing ? '' : 'on'} onClick={() => { setGuessing(false); show(at) }}>Learn it</button>
        <button type="button" aria-pressed={guessing} className={guessing ? 'on' : ''} onClick={() => { setGuessing(true); show(at) }}>Guess it</button>
      </div>
      <div className="flash-row">
        <button type="button" className="flash-arrow" aria-label="Card before" onClick={() => show(at - 1)}>‹</button>
        <button type="button" className={`flash${flipped ? ' flipped' : ''}${right ? ' right' : ''}`} onClick={flip}
          aria-label={flipped ? `${card.name}. ${card.fact} Turn back` : `${guessing && !right ? 'Mystery card' : card.name}. Turn the card over`}>
          <span className="flash-face"><CardArt card={card} /><strong>{guessing && !right ? '?' : cardTitle(card)}</strong></span>
          <span className="flash-face behind"><span className="flash-letters">{card.name}</span>{card.like && <span className="flash-like">{card.emoji} like {card.like}</span>}<span>{card.fact}</span></span>
        </button>
        <button type="button" className="flash-arrow" aria-label="Next card" onClick={() => show(at + 1)}>›</button>
      </div>
      <div className="kids-actions">
        <button type="button" onClick={hear}>🔊 Hear it</button>
        <MicButton kit={kit} onHeard={check} />
        <button type="button" className={right ? 'primary' : ''} onClick={() => show(at + 1)}>Next card</button>
      </div>
      {groups.length > 1 && <div className="card-groups" role="group" aria-label="Card sets">
        {groups.map((g) => { const done = g.list.every((c) => known.includes(c.id)); return <button type="button" key={g.start} aria-pressed={g === group} className={g === group ? 'on' : ''} onClick={() => show(g.start)}>{done && '⭐ '}{g.name}</button> })}
      </div>}
      <ul className="kids-dots" aria-label={`${group.list.filter((c) => known.includes(c.id)).length} of ${group.list.length} cards said in this set`}>
        {group.list.map((c, n) => { const i = group.start + n, label = c.number ? c.number.toLocaleString('en-US') : c.letter ? c.name : i + 1; return <li key={c.id}><button type="button" className={`${i === at ? 'now' : ''}${known.includes(c.id) ? ' known' : ''}`} aria-label={`Card ${label}${known.includes(c.id) ? ', said' : ''}`} onClick={() => show(i)}>{known.includes(c.id) ? '⭐' : label}</button></li> })}
      </ul>
      <button type="button" className="kids-next" onClick={() => kit.go({ id: 'quiz', topic: deck.id })}>Take the {deck.title.toLowerCase()} quiz →</button>
    </>
  )
}
