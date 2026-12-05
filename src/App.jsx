import { useEffect, useState } from 'react'
import { currentUser, logOut } from './auth.js'
import { wakeTutor } from './api.js'
import Workspace from './Workspace.jsx'
import SignIn from './SignIn.jsx'

// Only logged-in people can use StudyMate; everyone else sees the sign-in screen.
export default function App() {
  const [user, setUser] = useState(currentUser)
  // The hosted tutor starts waking while people log in, and is kept awake while StudyMate is open and in view.
  useEffect(() => {
    wakeTutor()
    const timer = setInterval(() => { if (!document.hidden) wakeTutor() }, 10 * 60000)
    return () => clearInterval(timer)
  }, [])
  if (!user) return <SignIn onDone={setUser} />
  return <Workspace key={user} user={user} onLogout={() => { logOut(); setUser(null) }} />
}
