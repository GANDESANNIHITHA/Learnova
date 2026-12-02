import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createTutor } from './server/tutor.mjs'

// With GEMINI_API_KEY in .env, `npm run dev` also runs the tutor, so the chatbot works locally without n8n.
// The key stays in the dev server: only names starting with VITE_ are ever put in the website.
function localTutor(env) {
  const key = env.GEMINI_API_KEY?.trim()
  return {
    name: 'local-tutor',
    apply: 'serve',
    config: () => (key ? { define: { 'import.meta.env.VITE_CHAT_URL': JSON.stringify('/api/chat') } } : {}),
    configureServer(server) {
      if (!key) return
      server.middlewares.use('/api/chat', createTutor({
        apiKey: key, model: env.GEMINI_MODEL || undefined, baseUrl: env.GEMINI_BASE_URL || undefined,
        allowOrigin: (o) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o),
      }))
      server.config.logger.info('  Tutor: running locally with Gemini')
    },
  }
}

// Relative base so the build works at https://<user>.github.io/studymate-ui/ as well as at a domain root.
export default defineConfig(({ mode }) => ({ base: './', plugins: [react(), localTutor(loadEnv(mode, process.cwd(), ''))] }))
