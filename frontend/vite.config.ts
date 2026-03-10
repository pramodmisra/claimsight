import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3002,
    proxy: {
      '/ws': { target: 'http://localhost:8003', ws: true },
      '/api': { target: 'http://localhost:8003' },
      '/health': { target: 'http://localhost:8003' },
    },
  },
})
