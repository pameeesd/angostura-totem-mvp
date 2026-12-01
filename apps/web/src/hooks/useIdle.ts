import { useCallback, useEffect, useRef, useState } from 'react'

export const IDLE_MS = Number(import.meta.env.VITE_IDLE_MS) || 120_000 // DEC-36
export const WARN_S = 20

/**
 * Inactividad del visitante (DEC-36): tras IDLE_MS sin toques muestra un aviso
 * con cuenta regresiva de WARN_S segundos y luego llama a onExpire.
 * Solo toques, teclado y rueda cuentan como actividad.
 */
export function useIdle(active: boolean, onExpire: () => void) {
  const [warning, setWarning] = useState(false)
  const [left, setLeft] = useState(WARN_S)
  const expireRef = useRef(onExpire)
  expireRef.current = onExpire
  const idleTimer = useRef<number | undefined>(undefined)
  const warnTimer = useRef<number | undefined>(undefined)
  const warningRef = useRef(false)

  const clear = useCallback(() => {
    window.clearTimeout(idleTimer.current)
    window.clearInterval(warnTimer.current)
  }, [])

  const startWarning = useCallback(() => {
    let n = WARN_S
    setLeft(n)
    warningRef.current = true
    setWarning(true)
    warnTimer.current = window.setInterval(() => {
      n -= 1
      setLeft(n)
      if (n <= 0) {
        window.clearInterval(warnTimer.current)
        warningRef.current = false
        setWarning(false)
        expireRef.current()
      }
    }, 1000)
  }, [])

  const arm = useCallback(() => {
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(startWarning, IDLE_MS)
  }, [startWarning])

  const keepGoing = useCallback(() => {
    window.clearInterval(warnTimer.current)
    warningRef.current = false
    setWarning(false)
    arm()
  }, [arm])

  useEffect(() => {
    if (!active) {
      clear()
      warningRef.current = false
      setWarning(false)
      return
    }
    arm()
    const onActivity = () => {
      if (!warningRef.current) arm()
    }
    const evs = ['pointerdown', 'keydown', 'wheel', 'scroll'] as const
    evs.forEach((e) => document.addEventListener(e, onActivity, { passive: true, capture: true }))
    return () => {
      evs.forEach((e) => document.removeEventListener(e, onActivity, { capture: true }))
      clear()
    }
  }, [active, arm, clear])

  return { warning, left, keepGoing }
}
