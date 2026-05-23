import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

export function FinMesSelector({ meses, mesActual, onChange }) {
  const [pickerOpen, setPickerOpen] = useState(false)

  if (!meses || meses.length === 0 || !mesActual) {
    return null
  }

  const idx = meses.findIndex(m => m.id === mesActual.id)
  const prev = idx > 0 ? meses[idx - 1] : null
  const next = idx < meses.length - 1 ? meses[idx + 1] : null

  const fmtRango = (m) => {
    const [yi, mi, di] = m.inicio.split('-')
    const [yf, mf, df] = m.fin.split('-')
    return `${di}/${mi} → ${df}/${mf}`
  }

  return (
    <>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 4px',
        gap: 8
      }}>
        <button
          onClick={() => prev && onChange(prev)}
          disabled={!prev}
          aria-label="Mes anterior"
          style={{ ...btnArrow, opacity: prev ? 1 : 0.3 }}
        >
          <ChevronLeft size={20} />
        </button>

        <button
          onClick={() => setPickerOpen(true)}
          style={{
            flex: 1,
            textAlign: 'center',
            padding: '4px 0'
          }}
        >
          <div style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 600,
            fontSize: 18,
            letterSpacing: '-0.02em',
            color: 'var(--text)',
            textTransform: 'capitalize',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8
          }}>
            {mesActual.nombre.toLowerCase()}
            {mesActual.esEstimado && (
              <span style={{
                fontSize: 10, color: 'var(--accent)',
                padding: '2px 6px', borderRadius: 5,
                background: 'var(--accent-soft)',
                fontFamily: 'var(--font-body)', fontWeight: 600,
                textTransform: 'uppercase', letterSpacing: '0.05em'
              }}>est</span>
            )}
          </div>
          <div style={{
            fontSize: 11,
            color: 'var(--muted)',
            fontFamily: 'var(--font-mono)',
            marginTop: 2
          }}>
            {fmtRango(mesActual)}
          </div>
        </button>

        <button
          onClick={() => next && onChange(next)}
          disabled={!next}
          aria-label="Mes siguiente"
          style={{ ...btnArrow, opacity: next ? 1 : 0.3 }}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {pickerOpen && (
        <MesPickerSheet
          meses={meses}
          mesActualId={mesActual.id}
          onPick={(m) => { onChange(m); setPickerOpen(false) }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </>
  )
}

function MesPickerSheet({ meses, mesActualId, onPick, onClose }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
        zIndex: 50, display: 'flex', alignItems: 'flex-end',
        animation: 'fadeIn 0.2s ease'
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="slide-up"
        style={{
          width: '100%',
          maxHeight: '70dvh',
          background: 'var(--surface-elevated)',
          borderRadius: '24px 24px 0 0',
          border: '1px solid var(--border)',
          padding: '12px 20px calc(20px + var(--safe-bottom))',
          display: 'flex', flexDirection: 'column'
        }}
      >
        <div style={{
          width: 36, height: 4, background: 'var(--border)',
          borderRadius: 2, margin: '0 auto 16px'
        }} />
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 18, fontWeight: 600,
          marginBottom: 12
        }}>Elegir mes</h2>
        <div
          className="scroll-area"
          style={{
            flex: 1, overflowY: 'auto',
            display: 'flex', flexDirection: 'column', gap: 6
          }}
        >
          {[...meses].reverse().map(m => {
            const sel = m.id === mesActualId
            return (
              <button
                key={m.id}
                onClick={() => onPick(m)}
                style={{
                  padding: '12px 14px',
                  background: sel ? 'var(--accent-soft)' : 'var(--surface)',
                  border: sel ? '1px solid var(--accent)' : '1px solid var(--border)',
                  borderRadius: 12,
                  textAlign: 'left',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{
                    fontSize: 15, fontWeight: 600,
                    color: sel ? 'var(--accent)' : 'var(--text)',
                    textTransform: 'capitalize'
                  }}>
                    {m.nombre.toLowerCase()}
                  </div>
                  <div style={{
                    fontSize: 11, color: 'var(--muted)',
                    fontFamily: 'var(--font-mono)', marginTop: 2
                  }}>
                    {m.inicio.slice(8,10)}/{m.inicio.slice(5,7)} → {m.fin.slice(8,10)}/{m.fin.slice(5,7)}
                  </div>
                </div>
                {m.esEstimado && (
                  <span style={{
                    fontSize: 10, color: 'var(--accent)',
                    padding: '3px 7px', borderRadius: 5,
                    background: 'var(--accent-soft)',
                    fontWeight: 600, textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>est</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const btnArrow = {
  width: 44, height: 44,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  borderRadius: 12,
  color: 'var(--muted)',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  transition: 'all 0.15s ease'
}
