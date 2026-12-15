import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const buildId =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
  process.env.VITE_CF_BUILD_ID?.trim() ||
  'local'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __CF_BUILD_ID__: JSON.stringify(buildId),
  },
})
