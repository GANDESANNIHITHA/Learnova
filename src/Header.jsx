import { useEffect, useRef, useState } from 'react'
import mark from './assets/applettek-mark.png'

// The top bar: the school portal's logo or Applettek's, Applettek Pro, and the menu.
export default function Header({ user, portal, pro, onNewChat, onLogout, onHistory, onPro, onAdmin, onPortal, onLeavePortal, onTheme }) {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !menu.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [open])

  const choose = (action) => () => { setOpen(false); action() }

  return (
    <header>
      <div className="brand-header">
        <img className="header-logo" src={portal?.logo || mark} alt={portal?.name ?? 'Applettek'} />
        <div>
          <h1>{portal?.name ?? 'StudyMate'}</h1>
          <p>{portal ? `${portal.tagline ? `${portal.tagline} · ` : ''}StudyMate by Applettek` : "Your tutor from kindergarten to master's · by Applettek"}</p>
        </div>
      </div>
      <div className="top-right">
        <button type="button" className={`pro-button${pro ? ' on' : ''}`} onClick={onPro} title={pro ? 'Applettek Pro is on' : 'Get Applettek Pro'}>
          {pro ? '★ Pro' : '★ Go Pro'}
        </button>
        <span className="who">Hi, <strong>{user}</strong></span>
        <div className="menu" ref={menu}>
          <button className="dots" aria-label="More options" aria-expanded={open} onClick={() => setOpen(!open)}>⋮</button>
          {open && (
            <div className="menu-list">
              <button onClick={choose(onHistory)}>Past history</button>
              <button onClick={choose(onNewChat)}>New chat</button>
              {onTheme && <button onClick={choose(onTheme)}>🎨 My theme</button>}
              <button onClick={choose(onPro)}>Applettek Pro</button>
              <button onClick={choose(onPortal)}>School portal</button>
              {portal && <button onClick={choose(onLeavePortal)}>Leave {portal.name}</button>}
              <button onClick={choose(onAdmin)}>Admin</button>
              <button onClick={choose(onLogout)}>Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
