import { useEffect, useRef, useState } from 'react'
import mark from './assets/applettek-mark.png'

export default function Header({ user, onNewChat, onLogout, onHistory }) {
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
        <img className="header-logo" src={mark} alt="Applettek" />
        <div><h1>StudyMate</h1><p>Your tutor from kindergarten to master's · by Applettek</p></div>
      </div>
      <div className="top-right">
        <span className="who">Hi, <strong>{user}</strong></span>
        <div className="menu" ref={menu}>
          <button className="dots" aria-label="More options" aria-expanded={open} onClick={() => setOpen(!open)}>⋮</button>
          {open && (
            <div className="menu-list">
              <button onClick={choose(onHistory)}>Past history</button>
              <button onClick={choose(onNewChat)}>New chat</button>
              <button onClick={choose(onLogout)}>Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
