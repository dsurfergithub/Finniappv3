import { CategoryIcon } from '../ui/primitives'
import { formatMoney } from '../../lib/format'

export function HorizontalBarChart({ data, max, onSelectCategory }) {
  const techo = max || Math.max(...data.map(d => d.total), 1)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map(({ cat, total, prevision, porcentaje }) => {
        const width = (total / techo) * 100
        const widthPrev = prevision ? (prevision / techo) * 100 : null
        const overflow = porcentaje !== null && porcentaje > 100

        return (
          <button
            key={cat.id}
            onClick={() => onSelectCategory?.(cat)}
            style={{
              padding: '12px 14px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              textAlign: 'left',
              cursor: 'pointer',
              transition: 'border-color 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = cat.color + '88'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            {/* Header con icono, nombre, importe */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              marginBottom: 8
            }}>
              <div style={{
                width: 26, height: 26, borderRadius: 8,
                background: `${cat.color}22`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                {cat.icono ? (
                  <CategoryIcon name={cat.icono} color={cat.color} size={14} />
                ) : (
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: cat.color }} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 13, fontWeight: 600,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                }}>{cat.nombre}</div>
              </div>
              <div className="mono" style={{
                fontSize: 13, fontWeight: 600,
                color: overflow ? 'var(--danger)' : 'var(--text)'
              }}>
                {formatMoney(total, { compact: true })}
              </div>
            </div>

            {/* Barra */}
            <div style={{
              position: 'relative',
              height: 8,
              background: 'var(--bg)',
              borderRadius: 4,
              overflow: 'visible'
            }}>
              {/* Línea de previsión (si existe) */}
              {widthPrev !== null && (
                <div style={{
                  position: 'absolute',
                  left: `${Math.min(widthPrev, 100)}%`,
                  top: -3, bottom: -3,
                  width: 2,
                  background: 'var(--muted)',
                  borderRadius: 1,
                  zIndex: 2
                }} />
              )}
              {/* Barra de gasto real */}
              <div style={{
                height: '100%',
                width: `${Math.min(width, 100)}%`,
                background: overflow
                  ? `linear-gradient(90deg, ${cat.color} 0%, var(--danger) 100%)`
                  : `linear-gradient(90deg, ${cat.color}aa, ${cat.color})`,
                borderRadius: 4,
                boxShadow: `0 0 8px ${cat.color}66`,
                transition: 'width 0.5s cubic-bezier(0.2, 0.9, 0.3, 1)'
              }} />
            </div>

            {/* Footer con % vs presupuesto */}
            {prevision !== null && prevision !== undefined && (
              <div style={{
                marginTop: 6,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: 'var(--muted)'
              }}>
                <span>de {formatMoney(prevision, { compact: true })} previstos</span>
                <span style={{
                  color: overflow ? 'var(--danger)' : 'var(--muted)',
                  fontWeight: 600
                }}>
                  {Math.round(porcentaje)}%
                </span>
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}
