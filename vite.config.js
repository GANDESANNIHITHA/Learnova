import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createTutor, freePlan } from './server/tutor.mjs'

// With a GEMINI_API_KEY line in .env, `npm run dev` also runs the tutor, so the chatbot works locally without n8n.
// The key stays in the dev server: only names starting with VITE_ are ever put in the website.
function localTutor(env) {
  const key = env.GEMINI_API_KEY?.trim()
  const local = key !== undefined // an empty key still uses the local tutor, which says the key is missing
  return {
    name: 'local-tutor',
    apply: 'serve',
    config: () => (local ? { define: { 'import.meta.env.VITE_CHAT_URL': JSON.stringify('/api/chat') } } : {}),
    configureServer(server) {
      if (!local) return
      server.middlewares.use('/api/chat', createTutor({
        apiKey: key, ...freePlan(env), model: env.GEMINI_MODEL || undefined, backupModel: env.GEMINI_BACKUP_MODEL || undefined, baseUrl: env.GEMINI_BASE_URL || undefined,
        allowOrigin: (o) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o),
      }))
      if (key) server.config.logger.info('  Tutor: running locally with Gemini')
      else server.config.logger.warn('  Tutor: GEMINI_API_KEY is empty in .env, so the chatbot cannot answer yet')
    },
  }
}

// Relative base so the build works at https://<user>.github.io/studymate-ui/ as well as at a domain root.
export default defineConfig(({ mode }) => ({ base: './', plugins: [react(), localTutor(loadEnv(mode, process.cwd(), ''))] }))
