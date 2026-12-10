import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { youtubeFeed } from './youtube.plugin'

export default defineConfig({
  plugins: [react(), youtubeFeed()],
  server: {
    host: true,
    port: 5173,
  },
})
