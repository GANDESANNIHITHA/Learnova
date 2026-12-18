import { useState } from 'react'
import { newSessionId } from './storage.js'
import { makeExam } from './studyTools.js'
import { CHECKED, NO_OFFICIAL_PRACTICE, TEST_GROUPS, formFor, resourcesFor, sectionTopic, testsFor, upcomingDates } from './testPrep.js'

const day = (d) => new Date(`${d}T12:00`).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
// Written answers (essays, writing samples) are practiced in the chat; multiple-choice sections as quizzes.
const isEssay = (s) => /essay|prompt|task/i.test(s.size ?? '') || /essay|writing sample|argumentative|writeplacer|analytical writing/i.test(s.name)

// Study tools › Test prep: only the entrance, admission and placement tests for the student's grade or level
// (src/testPrep.js). Each one shows what is on it, practice for each section, and adds the test date to Exam prep.
export default function TestPrepPanel({ level, today, blocked, onQuiz, onAsk, onAddExam }) {
  const tests = testsFor(level.id, level.grade)
  // Opens the first test of the student's own stage (the last group shown): the SAT in high school, the GRE in college.
  const [open, setOpen] = useState(() => {
    const stage = tests.at(-1)?.group
    return (tests.find((t) => t.group === stage && t.status === 'active') ?? tests.find((t) => t.status === 'active'))?.id ?? null
  })
  if (!tests.length) {
    return (
      <section className="box">
        <h3>No admission tests for {level.label} yet</h3>
        <p className="small">Entrance tests start from Grade 1 (the ISEE, for private schools). Keep building your reading and math skills, and use Quiz and Exam prep for your school tests.</p>
      </section>
    )
  }
  return (
    <>
      <section className="box test-intro">
        <p>These are the <strong>{tests.length} tests for {level.label}</strong>. Open one to see what is on it, practice each section with the tutor, and add your test date to Exam prep.</p>
        <p className="small hint">Only tests for your grade are shown, and the tutor helps with these ones. Facts were checked on each test’s official website in {CHECKED}; formats and dates change, so always confirm there before you register.</p>
      </section>
      {TEST_GROUPS.map((g) => {
        const list = tests.filter((t) => t.group === g.id)
        if (!list.length) return null
        return (
          <section key={g.id} className="test-group" aria-label={g.label}>
            <h3>{g.label}</h3>
            <p className="small hint">{g.blurb}</p>
            {list.map((t) => <TestCard key={t.id} test={t} grade={level.grade} today={today} blocked={blocked} open={open === t.id}
              onToggle={() => setOpen(open === t.id ? null : t.id)} onQuiz={onQuiz} onAsk={onAsk} onAddExam={onAddExam} />)}
          </section>
        )
      })}
    </>
  )
}

function TestCard({ test, grade, today, blocked, open, onToggle, onQuiz, onAsk, onAddExam }) {
  const form = formFor(test, grade)
  const formName = form?.split(' (')[0]
  const retired = test.status === 'retired'
  const name = `${test.name}${formName && formName !== test.name ? ` ${formName}` : ''}`
  return (
    <article className={`box test-card${retired ? ' retired' : ''}`}>
      <button className="test-head" aria-expanded={open} onClick={onToggle}>
        <span><strong>{test.name}</strong>{test.full !== test.name && <span className="hint"> · {test.full}</span>}</span>
        {retired ? <span className="tag">No longer given</span> : form && <span className="pill">You’d take: {formName}</span>}
      </button>
      {open && (retired ? <Retired test={test} grade={grade} onAsk={onAsk} /> : <Details test={test} grade={grade} name={name} form={form} today={today} blocked={blocked} onQuiz={onQuiz} onAsk={onAsk} onAddExam={onAddExam} />)}
    </article>
  )
}

function Retired({ test, grade, onAsk }) {
  return (
    <div className="test-body">
      <p>{test.retired}</p>
      <p><strong>What to do instead:</strong> {test.instead}</p>
      <Materials test={test} grade={grade} title="📚 Study materials for what to take instead" />
      <Links links={test.links} />
      <div className="actions"><button onClick={() => onAsk(`The ${test.full} is no longer given. What should I take or do instead, and how do I prepare for that?`)}>💬 Ask the tutor what to do instead</button></div>
    </div>
  )
}

function Details({ test, grade, name, form, today, blocked, onQuiz, onAsk, onAddExam }) {
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const dates = upcomingDates(test, today)
  function addExam(e) {
    e.preventDefault()
    const topics = test.sections.filter((s) => !s.unscored).map((s) => s.name.replace(/,\s*/g, ' / ')).join('\n')
    const exam = makeExam({ subject: name, date, topics }, newSessionId(), today)
    if (!exam) return setError('Pick your test date (from today on).')
    onAddExam(exam)
  }
  return (
    <div className="test-body">
      <p>{test.who}</p>
      {form && <p className="small">For you: the <strong>{form}</strong>.</p>}
      <dl className="test-facts">
        <dt>Format</dt><dd>{test.format}</dd>
        <dt>Time</dt><dd>{test.time}</dd>
        <dt>Scoring</dt><dd>{test.scoring}</dd>
        <dt>When</dt><dd>{test.when}{dates.length > 0 && <span className="test-dates">{dates.map((d) => <span key={d.date} className="pill">{day(d.date)}{d.deadline ? ` · register by ${day(d.deadline)}` : ''}</span>)}</span>}</dd>
      </dl>
      {test.confirm && <p className="test-note small">⚠️ {test.confirm}</p>}
      <h4>Sections</h4>
      <ul className="test-sections">
        {test.sections.map((s) => {
          const essay = isEssay(s), trial = s.unscored && !essay
          return (
            <li key={s.name}>
              <div className="test-section-top">
                <span><strong>{s.name}</strong>{s.unscored && <span className="tag">Not scored</span>}{s.size && <span className="hint small"> · {s.size}</span>}</span>
                {!trial && (essay
                  ? <button disabled={blocked} onClick={() => onAsk(`Give me one ${name} ${s.name} practice prompt. Tell me how long I have and what a strong answer does, then wait for my answer and give me feedback.`)}>✍️ Practice prompt</button>
                  : <button disabled={blocked} onClick={() => onQuiz({ subject: name, topic: sectionTopic(test, s), test: name })}>📝 Practice</button>)}
              </div>
              {s.topics?.length > 0 && <div className="chips test-topics">{s.topics.map((t) => <span key={t} className="pill">{t}</span>)}</div>}
            </li>
          )
        })}
      </ul>
      <Materials test={test} grade={grade} />
      {test.tips?.length > 0 && <><h4>Tips</h4><ul className="test-tips">{test.tips.map((t) => <li key={t}>{t}</li>)}</ul></>}
      <Links links={test.links} />
      <div className="test-actions">
        <button className="primary" disabled={blocked} onClick={() => onAsk(`Make me a study plan for the ${name}. Ask me my test date and how many hours a week I can study, then plan week by week through every section, with practice tests and review.`)}>💬 Make me a study plan</button>
        <form className="test-date" onSubmit={addExam}>
          <label>My test date<input type="date" min={today} value={date} onChange={(e) => { setDate(e.target.value); setError('') }} /></label>
          <button>🎯 Add to Exam prep</button>
        </form>
        {error && <p className="error small" role="alert">{error}</p>}
      </div>
    </div>
  )
}

function Links({ links = {} }) {
  const list = [['official', 'Official site'], ['practice', 'Free official practice'], ['register', 'Register'], ['more', 'More information']].filter(([k]) => links[k])
  if (!list.length) return null
  return (
    <p className="test-links">
      {list.map(([k, label]) => <a key={k} href={links[k]} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}
    </p>
  )
}

const COST = { free: 'Free', account: 'Free account', paid: 'Paid' }
// The study materials for this student's version of the test: from the test makers first, then free skill practice.
function Materials({ test, grade, title = '📚 Study materials' }) {
  const all = resourcesFor(test, grade)
  if (!all.length) return null
  const official = all.filter((r) => !r.skills), skills = all.filter((r) => r.skills)
  const item = (r) => (
    <li key={r.url}>
      <a href={r.url} target="_blank" rel="noopener noreferrer">{r.label} ↗</a>
      <span className={`cost ${r.cost}`}>{COST[r.cost]}</span>
      {r.note && <span className="hint small"> {r.note}</span>}
    </li>
  )
  return (
    <section className="test-materials" aria-label={`${test.name} study materials`}>
      <h4>{title}</h4>
      {NO_OFFICIAL_PRACTICE[test.id] && <p className="small hint">{NO_OFFICIAL_PRACTICE[test.id]}</p>}
      {official.length > 0 && <><p className="small strong">From the test makers</p><ul>{official.map(item)}</ul></>}
      {skills.length > 0 && <><p className="small strong">Practice the skills (Khan Academy, free)</p><ul>{skills.map(item)}</ul></>}
    </section>
  )
}
