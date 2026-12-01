import { useEffect, useRef, useState } from 'react'

export default function Header({ user, onNewChat, onLogin, onLogout, onHistory }) {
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
      <div><h1>StudyMate</h1><p>Your tutor from kindergarten to master's</p></div>
      <div className="top-right">
        {user ? <span className="who">Hi, <strong>{user}</strong></span>
          : <button className="primary" onClick={onLogin}>Log in</button>}
        <div className="menu" ref={menu}>
          <button className="dots" aria-label="More options" aria-expanded={open} onClick={() => setOpen(!open)}>⋮</button>
          {open && (
            <div className="menu-list">
              <button onClick={choose(onHistory)}>Past history</button>
              <button onClick={choose(onNewChat)}>New chat</button>
              {user ? <button onClick={choose(onLogout)}>Log out</button>
                : <button onClick={choose(onLogin)}>Log in</button>}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
