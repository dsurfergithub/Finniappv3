import { LayoutDashboard, List, TrendingUp, Tag, Settings } from 'lucide-react'

const TABS = [
  { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
  { id: 'movimientos', label: 'Movs.', icon: List },
  { id: 'forecast', label: 'Previsión', icon: TrendingUp },
  { id: 'categorias', label: 'Categorías', icon: Tag },
  { id: 'ajustes', label: 'Ajustes', icon: Settings }
]

export function BottomNav({ active, onChange }) {
  return (
    <nav style={{
      display: 'flex',
      borderTop: '1px solid var(--border)',
      background: 'var(--surface)',
      paddingBottom: 'var(--safe-bottom)'
    }}>
      {TABS.map(tab => {
        const Icon = tab.icon
        const isActive = tab.id === active
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            style={{
              flex: 1, minHeight: 60,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              gap: 3,
              color: isActive ? 'var(--accent)' : 'var(--muted)',
              position: 'relative',
              transition: 'color 0.15s ease'
            }}
          >
            {isActive && (
              <div style={{
                position: 'absolute', top: 0,
                left: '50%', transform: 'translateX(-50%)',
                width: 32, height: 2,
                background: 'var(--accent)',
                borderRadius: '0 0 2px 2px',
                boxShadow: '0 0 12px var(--accent-glow)'
              }} />
            )}
            <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />
            <span style={{
              fontSize: 10,
              fontWeight: isActive ? 600 : 500,
              letterSpacing: '-0.01em'
            }}>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
