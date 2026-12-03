import { networkInterfaces } from 'node:os'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/** IP de este equipo en la red Wi-Fi o cableada (se descartan los adaptadores virtuales). */
function ipDeLaRed(): string | undefined {
  const virtual = /vethernet|virtualbox|vmware|wsl|docker|loopback|bluetooth|tailscale|zerotier|vpn/i
  const ips = Object.entries(networkInterfaces())
    .filter(([nombre]) => !virtual.test(nombre))
    .flatMap(([, dirs]) => dirs ?? [])
    .filter((d) => d.family === 'IPv4' && !d.internal && !d.address.startsWith('169.254.'))
    .map((d) => d.address)
  return ips.find((ip) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) ?? ips[0]
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  /** `npm run dev:red`: el tótem queda visible en la red local y el QR apunta a la IP de este equipo. */
  const enRed = mode === 'red'
  const ip = enRed ? env.VITE_LAN_IP || ipDeLaRed() : undefined
  // En modo red el celular pide con la IP como Host; Django solo acepta «localhost», así que el proxy lo reescribe.
  const api = { target: env.VITE_API_PROXY || 'http://localhost:8000', changeOrigin: enRed }
  return {
    plugins: [react()],
    define: { 'import.meta.env.VITE_LAN_ORIGIN': JSON.stringify(ip ? `http://${ip}:5173` : '') },
    server: {
      port: 5173,
      strictPort: enRed, // el QR lleva el puerto 5173: si está ocupado, mejor fallar que cambiar de puerto
      host: enRed || undefined,
      // En desarrollo, /api va al backend Django: el navegador ve un solo origen y la sesión del guía
      // funciona sin CORS. Cambia el destino con VITE_API_PROXY si Django corre en otro puerto.
      // /media: fotos guardadas en disco por Django cuando no hay Supabase Storage.
      proxy: { '/api': api, '/media': api },
    },
  }
})
