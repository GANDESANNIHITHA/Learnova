// The big microphone button. `onHeard(guesses)` gets what the child may have said.
export default function MicButton({ kit, onHeard, label = 'Say it', seconds = 6, disabled }) {
  const { ear, hear } = kit, on = ear.state === 'listening'
  if (!ear.supported) return null
  const text = { idle: `🎤 ${label}`, starting: '🎤 Getting ready… (tap to stop)', listening: '👂 I am listening…', thinking: '💭 Thinking…' }[ear.state]
  return (
    <button type="button" className={`kids-mic ${ear.state}`} disabled={disabled || ear.state === 'thinking'} aria-pressed={on}
      onClick={async () => { if (on) return ear.finish(); if (ear.state === 'starting') return ear.cancel(); const guesses = await hear(seconds); if (guesses) onHeard(guesses) }}>{text}</button>
  )
}
