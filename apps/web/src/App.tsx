import { useCallback, useState } from 'react'
import './styles/tokens.css'
import './styles/global.css'
import Stage from './components/Stage'
import Reposo from './components/Reposo'
import IdleWarning from './components/IdleWarning'
import Home from './screens/Home'
import { I18nProvider, type Lang } from './i18n'
import { useIdle } from './hooks/useIdle'
import type { CatId } from './data/categories'

type Screen = 'reposo' | 'home'

export default function App() {
  const [screen, setScreen] = useState<Screen>('reposo')
  const [lang, setLang] = useState<Lang>('es')
  const [cat, setCat] = useState<CatId>('all')
  const [selected, setSelected] = useState<string | null>(null) // clave del lugar con la ficha abierta (placeKey)
  const [query, setQuery] = useState('')
  const [session, setSession] = useState(0)

  // Al expirar: limpia la sesión para el próximo visitante (DEC-36) y vuelve al reposo
  const resetSession = useCallback(() => {
    setLang('es')
    setCat('all')
    setSelected(null)
    setQuery('')
    setSession((n) => n + 1)
    setScreen('reposo')
  }, [])

  const idle = useIdle(screen !== 'reposo', resetSession)

  return (
    <I18nProvider lang={lang} setLang={setLang}>
      <Stage>
        <Home activeCat={cat} onSetCat={setCat} selectedKey={selected} onSelectKey={setSelected} query={query} onQuery={setQuery} session={session} />
        <IdleWarning show={idle.warning} left={idle.left} onContinue={idle.keepGoing} />
        {screen === 'reposo' && <Reposo onEnter={() => setScreen('home')} />}
      </Stage>
    </I18nProvider>
  )
}
