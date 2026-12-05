import { aiTools, diagnosePrompt, helpPrompts, weakAreas } from './plan/improve.js'
import { letterFor } from './plan/scores.js'

const ARROW = { up: ' ↑ improving', down: ' ↓ dropping' }

// Low marks → weak topics, help from the tutor and other AI tools, and an improvement plan.
export default function ImprovePanel({ scores, level, onAsk, chatBusy, onPlan }) {
  const areas = weakAreas(scores, level.topics)
  const young = level.id === 'elem' || level.id === 'middle'
  return (
    <details className="box improve" open={areas.length > 0}>
      <summary>Improve low marks{areas.length ? ` (${areas.length} subject${areas.length > 1 ? 's' : ''})` : ''}</summary>
      {!areas.length && (
        <p className="hint small">{scores.length ? 'No low marks: every subject and topic is at B- (80%) or above. Well done!'
          : 'Add test scores under Past scores (with topics if you can) to see which topics need work.'}</p>
      )}
      {areas.map((a) => (
        <section key={a.subject} className="improve-subject">
          <h3>{a.subject} <span className={`level ${a.status.replace(' ', '-')}`}>{letterFor(a.pct)} · {a.pct}% overall</span></h3>
          {a.topics.length > 0 ? (
            <ul className="rows">
              {a.topics.map((t) => {
                const ask = helpPrompts(a.subject, t.name, t.pct)
                return (
                  <li key={t.name}>
                    <span><strong>{t.name}</strong>: {letterFor(t.pct)} ({t.pct}%) <span className={`level ${t.status.replace(' ', '-')}`}>{t.status}</span>{ARROW[t.trend] ?? ''}</span>
                    <span className="actions">
                      <button disabled={chatBusy} onClick={() => onAsk(ask.explain)}>Explain</button>
                      <button disabled={chatBusy} onClick={() => onAsk(ask.practice)}>Practice questions</button>
                      <button disabled={chatBusy} onClick={() => onAsk(ask.quiz)}>Quiz me</button>
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="small">These marks have no topics yet.{' '}
              <button className="link" disabled={chatBusy} onClick={() => onAsk(diagnosePrompt(a.subject, a.pct))}>Let the tutor find your weak topics</button>
              {a.unchecked.length > 0 && <>, or add topic scores. Usual topics: {a.unchecked.join(', ')}.</>}
            </p>
          )}
          <div className="small">
            <strong>AI tools for {a.subject}:</strong>
            <ul className="tools">
              {aiTools(a.subject).map((tool) => (
                <li key={tool.name}><a href={tool.url} target="_blank" rel="noopener noreferrer">{tool.name}</a>: {tool.use}</li>
              ))}
            </ul>
          </div>
          <button className="primary" onClick={() => onPlan(a)}>Make an improvement plan for {a.subject}</button>
        </section>
      ))}
      {areas.length > 0 && (
        <p className="hint small">{young ? 'Many AI tools are for ages 13 and up: use them with a parent or teacher. ' : ''}
          Use AI to understand and practice, not to do graded work for you. Check answers with your teacher.</p>
      )}
    </details>
  )
}
