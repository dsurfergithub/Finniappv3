import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMonth, shiftMonth, getCurrentMonth } from '../../lib/format'

export function MonthSelector({ mes, onChange }) {
  const esMesActual = mes === getCurrentMonth()

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 4px',
      gap: 8
    }}>
      <button
        onClick={() => onChange(shiftMonth(mes, -1))}
        aria-label="Mes anterior"
        style={btnArrow}
      >
        <ChevronLeft size={20} />
      </button>

      <div style={{
        flex: 1,
        textAlign: 'center',
        fontFamily: 'var(--font-display)',
        fontWeight: 600,
        fontSize: 18,
        letterSpacing: '-0.02em',
        textTransform: 'capitalize',
        color: esMesActual ? 'var(--text)' : 'var(--muted)'
      }}>
        {formatMonth(mes).toLowerCase()}
        {esMesActual && (
          <span style={{
            marginLeft: 8,
            fontSize: 11,
            color: 'var(--accent)',
            padding: '2px 6px',
            borderRadius: 6,
            background: 'var(--accent-soft)',
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            verticalAlign: 'middle'
          }}>
            Ahora
          </span>
        )}
      </div>

      <button
        onClick={() => onChange(shiftMonth(mes, 1))}
        aria-label="Mes siguiente"
        style={btnArrow}
      >
        <ChevronRight size={20} />
      </button>
    </div>
  )
}

const btnArrow = {
  width: 44,
  height: 44,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 12,
  color: 'var(--muted)',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  transition: 'all 0.15s ease'
}
