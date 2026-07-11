import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const APPS_IN_TOSS_TDS_CHUNK_WARNING_LIMIT_KB = 1250

export default defineConfig({
  build: {
    chunkSizeWarningLimit: APPS_IN_TOSS_TDS_CHUNK_WARNING_LIMIT_KB,
  },
  plugins: [react()],
})
