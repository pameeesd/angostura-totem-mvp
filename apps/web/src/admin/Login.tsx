import { useState } from 'react'
import marca from '../assets/registro/marca.png'

/** Inicio de sesión del guía. SIMULADO: acepta cualquier correo con contraseña; el backend real usará Django auth. */
export default function Login({ onLogin }: { onLogin: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) || !pass) { setErr(true); return }
    onLogin(email.trim())
  }

  return (
    <main className="adm-login">
      <form className="adm-login-card" onSubmit={submit} noValidate>
        <img src={marca} alt="Angostura del Biobío" className="adm-login-logo" />
        <h1>Panel del guía</h1>
        <p className="adm-muted">Ingresa para revisar las solicitudes de las pymes.</p>
        {err && <p className="adm-alert err" role="alert">Ingresa un correo válido y tu contraseña.</p>}
        <label className="adm-field">
          <span>Correo</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="guia@ejemplo.cl" />
        </label>
        <label className="adm-field">
          <span>Contraseña</span>
          <input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
        </label>
        <button className="adm-btn primary big" type="submit">Entrar</button>
        <p className="adm-note">Modo demostración: acepta cualquier correo y contraseña. No hay seguridad real hasta conectar el backend.</p>
      </form>
    </main>
  )
}
