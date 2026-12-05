// Runs the StudyMate server for hosting (Render). All settings are environment variables: see server/app.mjs.
import { createServer } from 'node:http'
import { createApp } from './app.mjs'

const e = process.env
const app = await createApp(e)
const port = Number(e.PORT) || 8787
createServer(app).listen(port, () => {
  console.log(`StudyMate server listening on port ${port}`)
  if (!e.GEMINI_API_KEY) console.warn('  GEMINI_API_KEY is not set, so the tutor cannot answer.')
  if (!app.store.permanent) console.warn('  DATABASE_URL is not set: payments and school portals are kept in memory and lost when the server restarts.')
  if (!process.env.ADMIN_KEY) console.warn('  ADMIN_KEY is not set, so the admin screen (approving payments) is off.')
})
