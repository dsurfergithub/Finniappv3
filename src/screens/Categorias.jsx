import { useState } from 'react'
import { Plus } from 'lucide-react'
import { CategoryEditor } from '../components/ui/CategoryEditor'
import { CategoryIcon } from '../components/ui/primitives'
import { formatMoney } from '../lib/format'

export function Categorias({ store }) {
  const [editing, setEditing] = useState(null) // categoria | 'new' | null

  // Para cada categoría, calcular total histórico y nº de movimientos
  const conStats = store.state.categorias.map(cat => {
    const movs = store.state.movimientos.filter(m => m.categoria === cat.id)
    const total = movs.reduce((acc, m) => acc + Math.abs(m.importe), 0)
    return { ...cat, _count: movs.length, _total: total }
  }).sort((a, b) => b._total - a._total)

  return (
    <div className="scroll-area" style={{ flex: 1, padding: '24px 20px' }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 20
      }}>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 26, fontWeight: 700,
          letterSpacing: '-0.02em'
        }}>Categorías</h1>
        <button
          onClick={() => setEditing('new')}
          aria-label="Nueva categoría"
          style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg, var(--accent-strong), var(--accent))',
            color: 'var(--bg)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 12px var(--accent-glow)'
          }}
        ><Plus size={18} strokeWidth={2.5} /></button>
      </div>

      {conStats.length === 0 ? (
        <div style={{
          padding: 24, textAlign: 'center', color: 'var(--muted)',
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 14, fontSize: 14
        }}>
          Sin categorías. Importa un Excel o crea una nueva.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {conStats.map(cat => (
            <button
              key={cat.id}
              onClick={() => setEditing(cat)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 14px',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                textAlign: 'left',
                transition: 'border-color 0.15s ease'
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: `${cat.color}22`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 12px ${cat.color}44`,
                flexShrink: 0
              }}>
                {cat.icono ? (
                  <CategoryIcon name={cat.icono} color={cat.color} size={18} />
                ) : (
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: cat.color }} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{cat.nombre}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                  <span style={{ textTransform: 'capitalize' }}>{cat.tipo}</span>
                  {' · '}{cat._count} movimientos
                </div>
              </div>
              <div className="mono" style={{
                fontSize: 13, fontWeight: 600, color: 'var(--text)'
              }}>{formatMoney(cat._total, { compact: true })}</div>
            </button>
          ))}
        </div>
      )}

      {editing && (
        <CategoryEditor
          store={store}
          categoria={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
