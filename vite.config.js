import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // GitHub Pages serves the project from /vputi-idz1/, while local Vite
  // development keeps the application at the origin root.
  base: process.env.GITHUB_ACTIONS ? '/vputi-idz1/' : '/',
  plugins: [react()],
  test: {
    exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('@mui') || id.includes('@emotion') || id.includes('dayjs')) return 'mui'
          if (id.includes('leaflet') || id.includes('@react-leaflet')) return 'map'
          return undefined
        },
      },
    },
  },
})
