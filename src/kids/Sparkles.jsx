import { useMemo } from 'react'
import { createPortal } from 'react-dom'

const SHAPES = ['✦', '★', '✧', '●', '✿', '♥']
const COLORS = ['#ffd54f', '#ff6fa5', '#7c5cff', '#29b6f6', '#66d17a', '#ff9f43']

// Celebration sparkles over the whole screen. A new `burst.at` starts them again; `burst.big` is for finished quizzes.
export default function Sparkles({ burst }) {
  const bits = useMemo(() => Array.from({ length: burst?.big ? 90 : 46 }, (_, i) => {
    const angle = Math.random() * Math.PI * 2, far = 16 + Math.random() * (burst?.big ? 46 : 32)
    return { key: i, shape: SHAPES[i % SHAPES.length], style: {
      '--x': `${Math.cos(angle) * far}vw`, '--y': `${Math.sin(angle) * far}vh`, '--spin': `${Math.random() * 540 - 270}deg`,
      color: COLORS[i % COLORS.length], fontSize: `${14 + Math.random() * 26}px`, animationDelay: `${Math.random() * (burst?.big ? 0.7 : 0.25)}s` } }
  }), [burst?.at])
  if (!burst) return null
  return createPortal(
    <div className={`kid-sparkles${burst.big ? ' big' : ''}`} key={burst.at} aria-hidden="true">
      {bits.map((b) => <span key={b.key} style={b.style}>{b.shape}</span>)}
      <strong>{burst.big ? '🎉 Amazing! 🎉' : '✨ Yes! ✨'}</strong>
    </div>, document.body)
}
