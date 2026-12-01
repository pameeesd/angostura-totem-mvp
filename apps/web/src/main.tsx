import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/asap/600.css'
import '@fontsource/asap/700.css'
import '@fontsource/asap/800.css'
import '@fontsource/montserrat/400.css'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import './styles/tokens.css'
import './styles/global.css'
import App from './App'
import RegistroApp from './registro/RegistroApp'

// Dos aplicaciones en un mismo proyecto: el tótem (/) y el formulario de registro para emprendedores (/registro),
// que se abre desde cualquier dispositivo (por QR o enlace).
const isRegistro = location.pathname.replace(/\/+$/, '').endsWith('/registro')

createRoot(document.getElementById('root')!).render(<StrictMode>{isRegistro ? <RegistroApp /> : <App />}</StrictMode>)
