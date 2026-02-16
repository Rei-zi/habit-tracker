import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'My Habit Tracker',
        short_name: 'Habits',
        theme_color: '#8b5cf6',
        background_color: '#0c0c10',
        display: 'standalone',
      }
    })
  ],
})