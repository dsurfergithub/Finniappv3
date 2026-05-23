import { useState } from 'react'
import { Edit3 } from 'lucide-react'
import { Sheet, CategoryIcon, Button } from '../ui/primitives'
import { CategoryEditor } from '../ui/CategoryEditor'
import { formatMoney, formatDayMonth } from '../../lib/format'

export function CategoryDetailSheet({ store, categoria, mes, onClose }) {
  const [editing, setEditing] = useState(false)

  const movs = store.movimientosPorMes(mes)
    .filter(m => m.categoria === categoria.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))

  const total = movs.reduce((acc, m) => acc + Math.abs(m.importe), 0)

  if (editing) {
    return (
      <CategoryEditor
        store={store}
        categoria={categoria}
        onClose={() => setEditing(false)}
      />
    )
  }

  return (
    <Sheet title={null} onClose={onClose}>
      {/* Header con icono grande + total */}
      <div style={{
        padding: '8px 0 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        marginBottom: 4
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14,
          background: `${categoria.color}22`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 0 20px ${categoria.color}55`,
          flexShrink: 0
        }}>
          {categoria.icono ? (
            <CategoryIcon name={categoria.icono} color={categoria.color} size={22} />
          ) : (
            <div style={{ width: 16, height: 16, borderRadius: '50%', background: categoria.color }} />
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 20, fontWeight: 600,
            letterSpacing: '-0.02em',
            marginBottom: 2
          }}>{categoria.nombre}</h2>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>
            {movs.length} {movs.length === 1 ? 'movimiento' : 'movimientos'} en {mes.nombre.toLowerCase()}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={Edit3}
          onClick={() => setEditing(true)}
        />
      </div>

      <div style={{
        padding: 16,
        background: `linear-gradient(135deg, ${categoria.color}22, ${categoria.color}08)`,
        border: `1px solid ${categoria.color}44`,
        borderRadius: 14,
        marginBottom: 16,
        textAlign: 'center'
      }}>
        <div style={{
          fontSize: 11, color: 'var(--muted)',
          textTransform: 'uppercase', letterSpacing: '0.06em',
          fontWeight: 600, marginBottom: 4
        }}>Total</div>
        <div className="mono display" style={{
          fontSize: 28, fontWeight: 700,
          color: categoria.color
        }}>
          {formatMoney(total)}
        </div>
      </div>

      {/* Lista de movimientos */}
      {movs.length === 0 ? (
        <div style={{
          padding: 40,
          textAlign: 'center',
          color: 'var(--muted)',
          fontSize: 14
        }}>
          Sin movimientos en este mes
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {movs.map(m => (
            <div key={m.id} style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 12px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              gap: 10
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 13, fontWeight: 500,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>{m.concepto}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                  {formatDayMonth(m.fecha)}
                  {m.subcategoria && <> · {m.subcategoria}</>}
                </div>
              </div>
              <div className="mono" style={{
                fontSize: 13, fontWeight: 600,
                color: m.importe > 0 ? 'var(--success)' : 'var(--text)'
              }}>
                {formatMoney(m.importe, { withSign: true })}
              </div>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  )
}
