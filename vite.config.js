import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createApp } from './server/app.mjs'

// With a GEMINI_API_KEY line in .env, `npm run dev` also runs the Learnova server at /api: the tutor, Applettek Pro
// payments and school portals. Keys stay in the dev server: only names starting with VITE_ are ever put in the website.
// Locally, payments and portals are kept in .data/studymate.json. Add ADMIN_KEY=<12+ characters> to .env to try the admin screen.
function localServer(env) {
  const key = env.GEMINI_API_KEY?.trim()
  const local = key !== undefined // an empty key still runs the local server, which says the key is missing
  return {
    name: 'studymate-server',
    apply: 'serve',
    config: () => (local ? { define: { 'import.meta.env.VITE_CHAT_URL': JSON.stringify('/api/chat') } } : {}),
    async configureServer(server) {
      if (!local) return
      const app = await createApp({ APP_URL: 'http://localhost:5173/', ...env }, {
        allowOrigin: (o) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o),
        // STUDYMATE_DATA_FILE: the tests use a temporary file instead.
        devCodes: true, dataFile: env.STUDYMATE_DATA_FILE || '.data/studymate.json', log: { info: (m) => server.config.logger.info(m), warn: (m) => server.config.logger.warn(m), error: (...m) => server.config.logger.error(m.join(' ')) },
      })
      server.middlewares.use('/api', app)
      if (key) server.config.logger.info('  Learnova server: running locally at /api (tutor, payments, portals)')
      else server.config.logger.warn('  Tutor: GEMINI_API_KEY is empty in .env, so the chatbot cannot answer yet')
    },
  }
}

// Relative base so the build works at https://<user>.github.io/studymate-ui/ as well as at a domain root.
export default defineConfig(({ mode }) => ({ base: './', plugins: [react(), localServer(loadEnv(mode, process.cwd(), ''))] }))
