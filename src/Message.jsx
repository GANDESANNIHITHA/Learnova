import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { isOutOfSyllabus } from './curriculum.js'

// Some answers write maths as \(x\) or \[x\]. Turn those into the $$ form the page understands.
function latexBrackets(text) {
  const keep = (whole, maths) => maths.includes('$') || !maths.trim()
  return text
    .replace(/(?<!\\)\\\[([\s\S]+?)(?<!\\)\\\]/g, (m, x) => (keep(m, x) ? m : x.includes('\n') ? `\n\n$$\n${x.trim()}\n$$\n\n` : `$$${x.trim()}$$`))
    .replace(/(?<!\\)\\\(([\s\S]+?)(?<!\\)\\\)/g, (m, x) => (keep(m, x) ? m : `$$${x.trim().replace(/\s*\n\s*/g, ' ')}$$`))
}

// Keep prices such as "$100 and $200" as text while still rendering $x^2$ as math.
function protectDollars(text) {
  return text.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part, i) => i % 2 ? part :
    latexBrackets(part).replace(/\$\$[\s\S]+?\$\$|\$(?!\s)[^$\n]+?(?<![\s\\])\$(?!\d)|(?<!\\)\$/g,
      (m) => (m === '$' ? '\\$' : m))
  ).join('')
}

// Saved small pictures must be real image data, so a damaged or edited chat can't load anything else.
const picture = (thumb) => typeof thumb === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(thumb)

export default function Message({ role, text: saved, files }) {
  const text = typeof saved === 'string' ? saved : '(This message could not be shown.)'
  // A question outside the student's syllabus: shown as a reminder, not as an answer.
  if (role === 'tutor' && isOutOfSyllabus(text)) return (
    <div className="msg tutor">
      <div className="bubble syllabus-alert">
        <p className="alert-title"><span aria-hidden="true">⚠️</span> Out of syllabus</p>
        <p>{text}</p>
        <p className="small">Reminder: StudyMate only answers questions from your own grade's subjects and topics.</p>
      </div>
    </div>
  )
  return (
    <div className={`msg ${role}`}>
      <div className="bubble">
        {role === 'user' ? <>
          {Array.isArray(files) && files.length > 0 && (
            <div className="msg-files">
              {files.map((f, i) => (picture(f?.thumb) ? <img key={i} src={f.thumb} alt={String(f.name ?? 'Photo')} title={String(f.name ?? '')} />
                : <span key={i} className="file-chip">📄 {String(f?.name ?? 'File')}</span>))}
            </div>
          )}
          {text && <p>{text}</p>}
        </> : (
          <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}
            components={{
              table: ({ node, ...props }) => <div className="table-wrap"><table {...props} /></div>,
              a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
            }}>
            {protectDollars(text)}
          </ReactMarkdown>
        )}
      </div>
    </div>
  )
}
