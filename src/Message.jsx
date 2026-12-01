import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// Keep prices such as "$100 and $200" as text while still rendering $x^2$ as math.
function protectDollars(text) {
  return text.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part, i) => i % 2 ? part :
    part.replace(/\$\$[\s\S]+?\$\$|\$(?!\s)[^$\n]+?(?<![\s\\])\$(?!\d)|(?<!\\)\$/g,
      (m) => (m === '$' ? '\\$' : m))
  ).join('')
}

export default function Message({ role, text }) {
  return (
    <div className={`msg ${role}`}>
      <div className="bubble">
        {role === 'user' ? <p>{text}</p> : (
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
