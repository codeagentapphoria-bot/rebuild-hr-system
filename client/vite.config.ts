import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// https://vite.dev/config/
// Optional HTTPS dev server (for camera access over LAN/IP)
const useHttps = process.env.VITE_USE_HTTPS === 'true'
const keyPath = process.env.VITE_HTTPS_KEY || path.resolve(__dirname, '.cert/key.pem')
const certPath = process.env.VITE_HTTPS_CERT || path.resolve(__dirname, '.cert/cert.pem')
const httpsConfig = useHttps && fs.existsSync(keyPath) && fs.existsSync(certPath)
  ? { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) }
  : undefined

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    https: httpsConfig,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React core libraries
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // Query library
          'query-vendor': ['@tanstack/react-query'],
          // UI libraries
          'ui-vendor': ['lucide-react', 'clsx'],
          // PDF generation libraries
          'pdf-vendor': ['html2canvas', 'jspdf'],
          // QR code libraries
          'qrcode-vendor': ['qrcode', 'html5-qrcode'],
          // Form libraries
          'form-vendor': ['react-hook-form', '@hookform/resolvers', 'zod'],
          // Utilities
          'utils-vendor': ['papaparse', 'axios'],
        }
      }
    },
    chunkSizeWarningLimit: 600, // Increased from 500 to accommodate justified large chunks
  }
})
