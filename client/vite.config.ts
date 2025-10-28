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
  }
})
