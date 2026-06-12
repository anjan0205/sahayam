import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    proxy: {
      '/api/msg91': {
        target: 'https://control.msg91.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/msg91/, '/api/v5')
      }
    }
  }
})
