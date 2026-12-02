import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Relative base so the build works at https://<user>.github.io/studymate-ui/ as well as at a domain root.
export default defineConfig({ base: './', plugins: [react()] })
