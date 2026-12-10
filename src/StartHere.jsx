import { useState } from 'react'
import { KINDS, catchUpSchedule, dueLabel, dueText, gapPrompt, parsePasted, teacherMessage } from './plan/assignments.js'
import { TIPS, TOPICS, WHO, helpMessage, needsSafety, suggestedWho } from './helpMessage.js'
import { duration } from './plan/dates.js'
import StartChat, { MicField } from './StartChat.jsx'

const PANELS = [
  ['behind', "I'm behind", 'Where do I start?'],
  ['understand', "I don't understand this", 'Find the missing step'],
  ['help', 'I need help', 'What do I say?'],
]

// The three situations students can act on straight away.
export default function StartHere({ today, classes, assignments, minutes, user, onAdd, onPractice, tutor }) {
  const [open, setOpen] = useState(null)
  return (
    <section className="box start-here" aria-label="Start here">
      <h2>Start here</h2>
      <div className="start-buttons">
        {PANELS.map(([id, title, sub]) => (
          <button key={id} className={open === id ? 'on' : ''} aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
            <strong>{title}</strong><small>{sub}</small>
          </button>
        ))}
      </div>
      {open === 'behind' && <Behind today={today} classes={classes} assignments={assignments} minutes={minutes} user={user} onAdd={onAdd} onPractice={onPractice} tutor={tutor} />}
      {open === 'understand' && <Understand classes={classes} tutor={tutor} />}
      {open === 'help' && <Help classes={classes} user={user} onPractice={onPractice} tutor={tutor} />}
    </section>
  )
}

function CopyBox({ text, label }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="teacher-message">
      <textarea rows={Math.min(12, text.split('\n').length + 1)} readOnly value={text} aria-label={label} />
      <div className="actions"><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false) } }}>{copied ? 'Copied ✓' : 'Copy message'}</button></div>
    </div>
  )
}

// "I'm behind. Where do I start?": late and missed work, the time the student has each day, and a plan that fits.
function Behind({ today, classes, assignments, minutes, user, onAdd, onPractice, tutor }) {
  const overdue = assignments.filter((a) => !a.done && a.due < today)
  const [use, setUse] = useState(() => new Set(overdue.map((a) => a.id)))
  const [text, setText] = useState('')
  const [perDay, setPerDay] = useState(minutes || 45)
  const [absent, setAbsent] = useState(false)
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [plan, setPlan] = useState(null)
  const [added, setAdded] = useState(false)

  function make(e) {
    e.preventDefault()
    const extra = parsePasted(text, today, classes).map((m, i) => ({ ...m, id: `new-${i}`, isNew: true, due: absent && m.due && m.due < today ? null : m.due }))
    const work = [...overdue.filter((a) => use.has(a.id)), ...extra]
    setAdded(false)
    setPlan(work.length ? { ...catchUpSchedule(work, today, perDay), extra } : null)
  }
  function addNew() {
    const byId = new Map(plan.items.map((i) => [i.id, i]))
    onAdd(plan.extra.map(({ id, isNew, ...m }) => ({ ...m, due: m.due ?? byId.get(id)?.finish ?? today, confirm: !m.due })))
    setAdded(true)
  }
  const classesBehind = plan ? [...new Set(plan.items.map((i) => i.cls))] : []
  const titles = plan ? plan.items.map((i) => i.title).join(', ') : ''
  return (
    <div className="start-panel stack">
      <p className="small">List what you're behind on. Learnova puts late work first, then the nearest deadlines, and fits it into the time you have each day.</p>
      <form className="stack" onSubmit={make}>
        {overdue.length > 0 && (
          <fieldset><legend>Late work from your list</legend>
            {overdue.map((a) => (
              <label key={a.id} className="check small"><input type="checkbox" checked={use.has(a.id)} onChange={(e) => { const s = new Set(use); if (e.target.checked) s.add(a.id); else s.delete(a.id); setUse(s) }} />
                {a.cls ? `${a.cls}: ` : ''}{a.title} <span className="hint">({dueLabel(a.due, today)})</span></label>
            ))}
          </fieldset>
        )}
        <label>Anything else you're behind on or missed? One per line
          <MicField rows="3" value={text} onChange={setText} placeholder={'math worksheet 5.3 due Monday\nscience lab report\nEnglish reading chapter 7 due Friday'} />
        </label>
        <div className="fields">
          <label>Minutes I can spend each day<input type="number" min="10" max="300" step="5" value={perDay} onChange={(e) => setPerDay(Number(e.target.value) || 0)} /></label>
          <label className="check small"><input type="checkbox" checked={absent} onChange={(e) => setAbsent(e.target.checked)} /> I was absent</label>
          {absent && <label>From<input type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} /></label>}
          {absent && <label>To<input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} /></label>}
        </div>
        <button className="primary" disabled={!text.trim() && !use.size}>Make my catch-up plan</button>
      </form>
      {plan === null && text && <p className="small">Nothing to plan yet.</p>}
      {plan && (
        <div className="stack">
          <strong>Your catch-up plan ({duration(Number(perDay))} a day)</strong>
          <ol className="catch-days">
            {plan.days.filter((d) => d.items.length).map((d) => (
              <li key={d.date}><strong>{dueLabel(d.date, today)}</strong>
                <ul>{d.items.map((i) => <li key={i.id + d.date}>{i.minutes} min · {i.cls ? `${i.cls}: ` : ''}{i.title}{i.part === 'start' ? ' (start)' : i.part === 'continue' ? ' (keep going)' : i.part === 'finish' ? ' (finish)' : ''}</li>)}</ul>
              </li>
            ))}
          </ol>
          {plan.items.some((i) => i.late || i.tight || !i.due) && (
            <ul className="flags small">
              {plan.items.filter((i) => i.late).map((i) => <li key={`l${i.id}`}>⚠ <strong>{i.title}</strong> is already late: ask your teacher if you can still turn it in.</li>)}
              {plan.items.filter((i) => i.tight).map((i) => <li key={`t${i.id}`}>⚠ <strong>{i.title}</strong> won't be finished before it's due ({dueText(i.due, today)}): ask about more time, or add minutes.</li>)}
              {plan.items.filter((i) => !i.due).map((i) => <li key={`d${i.id}`}>? <strong>{i.title}</strong>: check the due date with your teacher.</li>)}
              {plan.items.some((i) => !i.finish) && <li>Some work doesn't fit in the next two weeks: add more minutes a day, or ask for help choosing what matters most.</li>}
            </ul>
          )}
          {plan.extra.length > 0 && <div className="actions"><button className="primary" disabled={added} onClick={addNew}>{added ? 'Added to your assignments ✓' : `Add ${plan.extra.length} to my assignments`}</button></div>}
          <strong className="small">Ask your teacher what to do first</strong>
          {classesBehind.map((cls) => {
            const items = plan.items.filter((i) => i.cls === cls)
            const text = absent ? teacherMessage({ cls, from, to, items, name: user })
              : helpMessage({ who: 'teacher', topic: 'absence', cls, details: `I'm behind on ${items.map((i) => i.title).join(', ')}, and I'm making a plan to catch up`, name: user })
            return <CopyBox key={cls || 'none'} text={text} label={`Message to ${cls || 'your'} teacher`} />
          })}
          <div className="actions">
            <button onClick={() => onPractice('practice-asking', `I'm behind${absent ? ' after missing school' : ''}. I want to ask my teacher which of these to do first, and whether I can still turn in late work: ${titles}.`)}>Practice asking my teacher</button>
          </div>
        </div>
      )}
      {tutor && <StartChat kind="behind" tutor={tutor} title="💬 Talk it through with the tutor"
        intro="Not sure where to start? Tell the tutor what's going on, or snap a photo of your assignment list. It asks a quick question if it needs to, then helps you pick what to do first."
        placeholder="e.g. I missed three days and I have a math test Friday…"
        context={() => ({ late: overdue.filter((a) => use.has(a.id)), minutes: perDay })} />}
    </div>
  )
}

// "I don't understand this.": the tutor finds the missing step (maybe an earlier skill), gives a hint, then practice.
function Understand({ classes, tutor }) {
  const [cls, setCls] = useState('')
  return (
    <div className="start-panel stack">
      <p className="small">Say what you're stuck on: type it, tap 🎤 to speak, or take a photo of the worksheet. The tutor asks a quick question or two to find the step you're missing (sometimes it's an earlier skill), gives you a hint, then a problem to try.</p>
      <div className="fields">
        <label>Class<select value={cls} onChange={(e) => setCls(e.target.value)}><option value="">Choose…</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      {tutor && <StartChat kind="understand" tutor={tutor} title="💬 Find my missing step"
        intro="Ask about anything from your classes. You can keep chatting: answer the tutor's questions and try its practice problem."
        placeholder="e.g. We're solving equations like 3/4 x = 6, but I still get confused by fractions."
        context={() => ({ cls })} />}
    </div>
  )
}

// "I need help. What do I say?": who to ask, a clear message, tips, and practice.
function Help({ classes, user, onPractice, tutor }) {
  const [topic, setTopic] = useState('gap')
  const [who, setWho] = useState('teacher')
  const [details, setDetails] = useState('')
  const [cls, setCls] = useState('')
  const ready = details.trim().length >= 10
  const safety = needsSafety(topic, details)
  const order = [...suggestedWho(topic), ...Object.keys(WHO).filter((w) => !suggestedWho(topic).includes(w))]
  return (
    <div className="start-panel stack">
      <p className="small">It's normal to need help, and saying it clearly makes it easier for someone to help you. Pick what's going on and who you'll tell, then write it in your own words.</p>
      <div className="fields">
        <label>What's going on?
          <select value={topic} onChange={(e) => { setTopic(e.target.value); setWho(suggestedWho(e.target.value)[0]) }}>{Object.entries(TOPICS).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select>
        </label>
        <label>Who will you ask?
          <select value={who} onChange={(e) => setWho(e.target.value)}>{order.map((w) => <option key={w} value={w}>{WHO[w].label}{suggestedWho(topic)[0] === w ? ' (a good first choice)' : ''}</option>)}</select>
        </label>
        {(who === 'teacher' || topic === 'gap' || topic === 'access') && <label>Class (optional)<select value={cls} onChange={(e) => setCls(e.target.value)}><option value="">None</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></label>}
      </div>
      <label>In your own words, what's happening?
        <MicField rows="3" value={details} onChange={setDetails} placeholder={TOPICS[topic].example} />
      </label>
      {safety && (
        <div className="banner safety" role="note">
          <strong>You don't have to handle this alone.</strong> If someone is hurting you or you feel unsafe, tell a trusted adult today. If you're thinking about hurting yourself, call or text <strong>988</strong> (US) any time. For bullying, <a href="https://www.stopbullying.gov/" target="_blank" rel="noopener noreferrer">StopBullying.gov</a> has advice for students.
        </div>
      )}
      {!ready && <p className="hint small">Write a line or two above, and your message appears here.</p>}
      {ready && (
        <>
          <strong className="small">Your message</strong>
          <CopyBox text={helpMessage({ who, topic, details, cls, name: user })} label="Your message" />
          <ul className="small tips">{TIPS[who].map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="actions">
            <button onClick={() => onPractice('practice-asking', `I'm going to talk to ${WHO[who].label.toLowerCase()} about this: ${details.trim()}`)}>Practice saying it</button>
          </div>
        </>
      )}
      {tutor && <StartChat kind="help" tutor={tutor} title="💬 Talk to the tutor about it"
        intro="Not sure who to ask or what to say? Tell the tutor what's happening, in writing or by voice. It helps you choose the right person and the words to use."
        placeholder="e.g. I don't understand the project and I'm scared to ask my teacher…"
        context={() => ({ topic: TOPICS[topic].label, cls })} safety={(t) => needsSafety(topic, t)} />}
    </div>
  )
}
