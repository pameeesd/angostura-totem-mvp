import { createContext, useContext, type ReactNode } from 'react'
import { translate, type Lang, type TextKey } from './texts'

interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (k: TextKey, vars?: Record<string, string | number>) => string
}

const C = createContext<Ctx | null>(null)

export function RegProvider({ lang, setLang, children }: { lang: Lang; setLang: (l: Lang) => void; children: ReactNode }) {
  const t = (k: TextKey, vars?: Record<string, string | number>) => translate(lang, k, vars)
  return <C.Provider value={{ lang, setLang, t }}>{children}</C.Provider>
}

export function useReg() {
  const v = useContext(C)
  if (!v) throw new Error('useReg fuera de RegProvider')
  return v
}
