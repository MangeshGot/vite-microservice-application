import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/microservice-2-app/',
  plugins: [react()],
  server: {
    port: 5174,
    cors: true
  },
  build: {
    rollupOptions: {
      output: {
        entryFileNames: 'assets/main.js',
        assetFileNames: 'assets/[name].[ext]',
        chunkFileNames: 'assets/[name].js'
      }
    }
  }
})

