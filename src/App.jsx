import { useState } from 'react'
import { currentUser, logOut } from './auth.js'
import Workspace from './Workspace.jsx'
import LoginDialog from './LoginDialog.jsx'

export default function App() {
  const [user, setUser] = useState(currentUser)
  const [showLogin, setShowLogin] = useState(false)
  return (
    <>
      <Workspace key={user ?? 'guest'} user={user} onLogin={() => setShowLogin(true)}
        onLogout={() => { logOut(); setUser(null) }} />
      {showLogin && <LoginDialog onClose={() => setShowLogin(false)}
        onDone={(name) => { setUser(name); setShowLogin(false) }} />}
    </>
  )
}
