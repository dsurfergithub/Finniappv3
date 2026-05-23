// Gráfico vertical: barras agrupadas previsto/real por mes financiero

import { formatMoney } from '../../lib/format'

export function EvolutionChart({ meses, store }) {
  // Para cada mes, calcula previsto (suma previsiones) y real (suma gastos)
  const datos = meses.map(mes => {
    const movs = store.movimientosPorMes(mes)
    const real = movs
      .filter(m => m.importe < 0)
      .reduce((a, m) => a + Math.abs(m.importe), 0)

    // Previsto: suma de previsiones de gastos para ese mes (usar clave del mes)
    const previsto = store.state.previsiones
      .filter(p => p.mes === mes.clave)
      .reduce((acc, p) => {
        const cat = store.categoriaPorId(p.categoria)
        return cat?.tipo === 'ingreso' ? acc : acc + p.base
      }, 0)

    return { mes, real, previsto }
  })

  const max = Math.max(
    ...datos.map(d => Math.max(d.real, d.previsto)),
    1
  )

  return (
    <div style={{
      padding: 16,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 14
    }}>
      {/* Leyenda */}
      <div style={{
        display: 'flex', gap: 16,
        fontSize: 11, color: 'var(--muted)',
        marginBottom: 16
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            width: 10, height: 10, borderRadius: 2,
            background: 'var(--muted)'
          }} />
          Previsto
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            width: 10, height: 10, borderRadius: 2,
            background: 'linear-gradient(180deg, var(--accent), var(--accent-strong))',
            boxShadow: '0 0 8px var(--accent-glow)'
          }} />
          Real
        </span>
      </div>

      {/* Barras */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 12,
        height: 140,
        marginBottom: 8
      }}>
        {datos.map(({ mes, real, previsto }, i) => {
          const hReal = (real / max) * 100
          const hPrev = (previsto / max) * 100
          const overflow = previsto > 0 && real > previsto

          return (
            <div key={mes.id} style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              gap: 3,
              position: 'relative'
            }}>
              {/* Tooltip top */}
              <div style={{
                position: 'absolute',
                top: -2,
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: 10,
                color: overflow ? 'var(--danger)' : 'var(--text)',
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                whiteSpace: 'nowrap'
              }}>
                {formatMoney(real, { compact: true })}
              </div>

              {previsto > 0 && (
                <div style={{
                  width: '40%',
                  height: `${hPrev}%`,
                  background: 'var(--muted)',
                  opacity: 0.5,
                  borderRadius: '4px 4px 0 0',
                  transition: 'height 0.5s cubic-bezier(0.2, 0.9, 0.3, 1)',
                  minHeight: hPrev > 0 ? 2 : 0
                }} />
              )}
              <div style={{
                width: previsto > 0 ? '40%' : '70%',
                height: `${hReal}%`,
                background: overflow
                  ? 'linear-gradient(180deg, var(--danger), var(--accent-strong))'
                  : 'linear-gradient(180deg, var(--accent), var(--accent-strong))',
                borderRadius: '4px 4px 0 0',
                boxShadow: overflow ? '0 0 12px var(--danger)' : '0 0 12px var(--accent-glow)',
                transition: 'height 0.5s cubic-bezier(0.2, 0.9, 0.3, 1)',
                minHeight: hReal > 0 ? 2 : 0
              }} />
            </div>
          )
        })}
      </div>

      {/* Labels mes */}
      <div style={{ display: 'flex', gap: 12 }}>
        {datos.map(({ mes }) => (
          <div key={mes.id} style={{
            flex: 1,
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--muted)',
            textTransform: 'capitalize',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {mes.nombre.split(' ')[0].slice(0, 3).toLowerCase()}
          </div>
        ))}
      </div>
    </div>
  )
}
