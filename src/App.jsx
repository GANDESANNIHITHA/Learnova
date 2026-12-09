import { useEffect, useState } from 'react'
import { currentUser, logOut } from './auth.js'
import { wakeTutor } from './api.js'
import { getPortal, reportSignup } from './server.js'
import { flushSignups } from './signupReport.js'
import { applyPortal, chosenSlug, forgetPortal, rememberPortal, savedPortal } from './portal.js'
import Workspace from './Workspace.jsx'
import SignIn from './SignIn.jsx'

// Only logged-in people can use Learnova; everyone else sees the sign-in screen.
// A school portal link (?portal=green-valley) shows that school's logo, name and colours.
export default function App() {
  const [user, setUser] = useState(currentUser)
  const [portal, setPortal] = useState(() => { const s = savedPortal(); return s?.slug && s.slug === chosenSlug() ? s : null })
  // The hosted tutor starts waking while people log in, and is kept awake while Learnova is open and in view.
  useEffect(() => {
    wakeTutor()
    flushSignups(reportSignup).catch(() => {}) // a new-account report that could not be sent before
    const timer = setInterval(() => { if (!document.hidden) wakeTutor() }, 10 * 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => { applyPortal(portal) }, [portal])
  // The portal's latest branding (the saved copy shows at once while this loads).
  useEffect(() => { const slug = chosenSlug(); if (slug) usePortal(slug, false) }, [])

  async function usePortal(slug, loud = true) {
    try {
      const p = (await getPortal(slug)).portal
      rememberPortal(p); setPortal(p)
      return p
    } catch (e) {
      if (e.status === 404) { forgetPortal(); setPortal(null) }
      if (loud) throw e
    }
  }
  function leavePortal() {
    forgetPortal(); setPortal(null)
    if (new URLSearchParams(location.search).has('portal')) history.replaceState(null, '', location.pathname)
  }

  if (!user) return <SignIn onDone={setUser} portal={portal} />
  return <Workspace key={user} user={user} portal={portal} onUsePortal={usePortal} onLeavePortal={leavePortal} onLogout={() => { logOut(); setUser(null) }} />
}
