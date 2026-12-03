import { useState } from 'react'
import marca from '../assets/registro/marca.png'
import { login, type User } from './store'

/** Inicio de sesión del guía con la cuenta creada en el backend (`python manage.py crear_guia`). */
export default function Login({ onLogin, notice }: { onLogin: (user: User) => void; notice?: string | null }) {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) || !pass) { setErr('Ingresa un correo válido y tu contraseña.'); return }
    setBusy(true)
    setErr(null)
    try {
      onLogin(await login(email.trim(), pass))
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="adm-login">
      <form className="adm-login-card" onSubmit={submit} noValidate>
        <img src={marca} alt="Angostura del Biobío" className="adm-login-logo" />
        <h1>Panel del guía</h1>
        <p className="adm-muted">Ingresa para revisar las solicitudes de las pymes.</p>
        {(err || notice) && <p className="adm-alert err" role="alert">{err || notice}</p>}
        <label className="adm-field">
          <span>Correo</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="guia@ejemplo.cl" />
        </label>
        <label className="adm-field">
          <span>Contraseña</span>
          <input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
        </label>
        <button className="adm-btn primary big" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
