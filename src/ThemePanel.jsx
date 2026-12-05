import Modal from './Modal.jsx'
import { CAREERS, CHARACTERS, CLASSIC, KID_LEVELS, themeMessage } from './themes.js'
import { CareerAvatar, Character, ThemeFigure } from './ThemeArt.jsx'

// The sidebar card: the student's character (K-12) or career avatar (college and master's), with a cheerful or motivating line.
export function ThemeBuddy({ theme, onChange }) {
  if (theme.kind === 'classic') {
    return (
      <section className="panel theme-buddy classic">
        <p className="small"><strong>🎨 Make StudyMate yours</strong><br />Pick a favourite character or career avatar to decorate your app and chat.</p>
        <button type="button" onClick={onChange}>Choose a theme</button>
      </section>
    )
  }
  return (
    <section className={`panel theme-buddy ${theme.kind}`} aria-label={theme.kind === 'kid' ? 'My character' : 'My career goal'}>
      <ThemeFigure theme={theme} className="buddy-figure" />
      <div className="buddy-text">
        <small>{theme.kind === 'kid' ? 'Your study buddy' : '🎯 My career goal'}</small>
        <strong>{theme.name}</strong>
        <p className="buddy-says">{theme.kind === 'career' ? `“${themeMessage(theme)}”` : themeMessage(theme)}</p>
        <button type="button" className="link" onClick={onChange}>🎨 Change {theme.kind === 'kid' ? 'character' : 'avatar'}</button>
      </div>
    </section>
  )
}

// Choosing a theme: cartoon characters for K-12, career avatars for college and master's, or the classic look.
export function ThemePicker({ levelId, theme, onPick, onClose }) {
  const kids = KID_LEVELS.includes(levelId)
  const options = kids ? CHARACTERS : CAREERS
  return (
    <Modal title={kids ? 'Pick your favourite character' : 'Pick your career avatar'} onClose={onClose}>
      <p className="hint small">{kids ? 'Your character decorates StudyMate and your chat, and cheers you on.' : 'Keep your goal in sight: your avatar and a new motivating quote each day.'}</p>
      <div className="theme-grid">
        {options.map((o) => (
          <button key={o.id} type="button" className={`theme-option${theme.id === o.id ? ' on' : ''}`} aria-pressed={theme.id === o.id}
            style={{ '--opt': o.brand, '--brand-soft': o.soft }} onClick={() => onPick(o.id)}>
            {kids ? <Character id={o.id} /> : <CareerAvatar id={o.id} />}
            <span>{kids ? o.name : `Future ${o.title}`}</span>
          </button>
        ))}
        <button type="button" className={`theme-option classic${theme.kind === 'classic' ? ' on' : ''}`} aria-pressed={theme.kind === 'classic'} onClick={() => onPick(CLASSIC.id)}>
          <span className="classic-mark" aria-hidden="true">✦</span>
          <span>{CLASSIC.name}</span>
        </button>
      </div>
    </Modal>
  )
}
