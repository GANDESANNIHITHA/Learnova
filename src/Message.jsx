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

// Tutor text (Markdown with maths) outside the chat, e.g. quiz questions and note summaries. `inline`: no paragraph gaps.
export function Markdown({ text, inline = false }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}
      components={{ ...(inline ? { p: ({ node, ...props }) => <span {...props} /> } : {}), a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" /> }}>
      {protectDollars(String(text ?? ''))}
    </ReactMarkdown>
  )
}

// Saved small pictures must be real image data, so a damaged or edited chat can't load anything else.
const picture = (thumb) => typeof thumb === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(thumb)

// A picture made by Learnova (Study tools › Pictures, or "Make a picture" in the chat), with its short explanation.
// `full`: the full-size picture while this page is open (only a smaller copy is saved).
export function PictureResult({ src, full, prompt, explanation }) {
  if (!picture(src)) return <p className="hint">(This picture could not be shown.)</p>
  const name = `learnova-${String(prompt ?? 'picture').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'picture'}.jpg`
  return (
    <div className="picture-result">
      <img src={full ?? src} alt={`Picture made by Learnova: ${prompt ?? ''}`} />
      {explanation && <div className="picture-explain"><strong>💡 In simple words</strong><Markdown text={explanation} /></div>}
      <a className="button small-button" href={full ?? src} download={name}>⬇ Download</a>
    </div>
  )
}

export default function Message({ role, text: saved, files, image, imagePrompt, full }) {
  // A picture the tutor made, with its explanation as the text.
  if (role === 'tutor' && image) return (
    <div className="msg tutor"><div className="bubble picture-bubble"><PictureResult src={image} full={full} prompt={imagePrompt} explanation={saved} /></div></div>
  )
  const text = typeof saved === 'string' ? saved : '(This message could not be shown.)'
  // A question outside the student's syllabus: shown as a reminder, not as an answer.
  if (role === 'tutor' && isOutOfSyllabus(text)) return (
    <div className="msg tutor">
      <div className="bubble syllabus-alert">
        <p className="alert-title"><span aria-hidden="true">⚠️</span> Out of syllabus</p>
        <p>{text}</p>
        <p className="small">Reminder: Learnova only answers questions from your own grade's subjects and topics.</p>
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
