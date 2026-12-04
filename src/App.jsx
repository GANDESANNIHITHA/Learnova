import { useEffect, useState } from 'react'
import { currentUser, logOut } from './auth.js'
import { wakeTutor } from './api.js'
import Workspace from './Workspace.jsx'
import SignIn from './SignIn.jsx'

// Only logged-in people can use StudyMate; everyone else sees the sign-in screen.
export default function App() {
  const [user, setUser] = useState(currentUser)
  useEffect(() => { wakeTutor() }, []) // the hosted tutor starts waking while people log in
  if (!user) return <SignIn onDone={setUser} />
  return <Workspace key={user} user={user} onLogout={() => { logOut(); setUser(null) }} />
}
