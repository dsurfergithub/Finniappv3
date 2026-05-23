import { useState, useEffect } from 'react'
import { useFinniStore } from './hooks/useFinniStore'
import { BottomNav } from './components/layout/BottomNav'
import { Dashboard } from './screens/Dashboard'
import { Movimientos } from './screens/Movimientos'
import { Forecast } from './screens/Forecast'
import { Categorias } from './screens/Categorias'
import { Ajustes } from './screens/Ajustes'
import { Importar } from './screens/Importar'
import { Onboarding } from './screens/Onboarding'

export default function App() {
  const store = useFinniStore()
  const [tab, setTab] = useState('dashboard')
  const [mes, setMes] = useState(null)
  const [showOnboarding, setShowOnboarding] = useState(store.isEmpty)
  const [showImporter, setShowImporter] = useState(false)

  // Sincronizar mes seleccionado: si no hay, usar mesActual del store
  useEffect(() => {
    if (!mes && store.mesActual) {
      setMes(store.mesActual)
    } else if (mes && store.mesesFinancieros.length > 0) {
      // Comprobar que el mes seleccionado sigue existiendo
      const exists = store.mesesFinancieros.find(m => m.id === mes.id)
      if (!exists) setMes(store.mesActual)
    }
  }, [store.mesActual, store.mesesFinancieros, mes])

  if (showOnboarding && store.isEmpty) {
    return (
      <Onboarding onStart={() => {
        setShowOnboarding(false)
        setShowImporter(true)
      }} />
    )
  }

  if (showImporter) {
    return (
      <>
        <Header showBack onBack={() => {
          if (store.isEmpty) setShowOnboarding(true)
          setShowImporter(false)
        }} />
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Importar store={store} onDone={() => {
            setShowImporter(false)
            setMes(store.mesActual)
          }} />
        </main>
      </>
    )
  }

  return (
    <>
      <Header />
      <main style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        overflow: 'hidden', position: 'relative'
      }}>
        {tab === 'dashboard' && <Dashboard store={store} mes={mes} setMes={setMes} onImport={() => setShowImporter(true)} />}
        {tab === 'movimientos' && <Movimientos store={store} mes={mes} setMes={setMes} />}
        {tab === 'forecast' && <Forecast store={store} />}
        {tab === 'categorias' && <Categorias store={store} />}
        {tab === 'ajustes' && <Ajustes store={store} onImport={() => setShowImporter(true)} />}
      </main>
      <BottomNav active={tab} onChange={setTab} />
    </>
  )
}

function Header({ showBack, onBack }) {
  return (
    <header style={{
      padding: 'calc(var(--safe-top) + 16px) 20px 8px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 12
    }}>
      {showBack ? (
        <button onClick={onBack} style={{
          color: 'var(--muted)', fontSize: 14, fontWeight: 500, padding: '4px 0'
        }}>← Volver</button>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/icon-192.png" alt=""
            style={{
              width: 28, height: 28, borderRadius: 8,
              boxShadow: '0 2px 12px var(--accent-glow)'
            }} />
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22, fontWeight: 700,
            letterSpacing: '-0.03em',
            background: 'linear-gradient(135deg, var(--text) 0%, var(--accent) 120%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>finni</div>
        </div>
      )}
      <div style={{
        fontSize: 11, color: 'var(--dim)',
        fontFamily: 'var(--font-mono)', letterSpacing: '0.05em'
      }}>v2.0</div>
    </header>
  )
}
