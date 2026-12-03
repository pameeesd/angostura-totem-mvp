import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    plugins: [react()],
    server: {
      port: 5173,
      // En desarrollo, /api va al backend Django: el navegador ve un solo origen y la sesión del guía
      // funciona sin CORS. Cambia el destino con VITE_API_PROXY si Django corre en otro puerto.
      proxy: {
        '/api': { target: env.VITE_API_PROXY || 'http://localhost:8000', changeOrigin: false },
        // fotos guardadas en disco por Django cuando no hay Supabase Storage
        '/media': { target: env.VITE_API_PROXY || 'http://localhost:8000', changeOrigin: false },
      },
    },
  }
})
