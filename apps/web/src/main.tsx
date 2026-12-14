import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/asap/600.css'
import '@fontsource/asap/700.css'
import '@fontsource/asap/800.css'
import '@fontsource/montserrat/400.css'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'

// Cuatro aplicaciones en un mismo proyecto: el tótem (/), el formulario de registro para emprendedores (/registro),
// la ficha para el celular que abre el QR del tótem (/lugar/<id>) y el panel del guía (/admin). Cada una se carga por separado (con sus propios estilos) para que no se pisen.
const path = location.pathname.replace(/\/+$/, '')
const load = path.endsWith('/registro')
  ? () => import('./registro/RegistroApp')
  : /\/lugar\/\d+$/.test(path)
    ? () => import('./lugar/LugarApp')
    : path.endsWith('/admin')
    ? () => import('./admin/AdminApp')
    : () => import('./App')

load().then(({ default: Root }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  )
})
