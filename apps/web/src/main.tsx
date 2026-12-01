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
import AdminApp from './admin/AdminApp'

// Tres aplicaciones en un mismo proyecto: el tótem (/), el formulario de registro para emprendedores (/registro)
// y el panel del guía (/admin). Las dos últimas se abren desde cualquier dispositivo.
const path = location.pathname.replace(/\/+$/, '')
const Root = path.endsWith('/registro') ? RegistroApp : path.endsWith('/admin') ? AdminApp : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
