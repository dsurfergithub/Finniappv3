import { useMemo, useState, useEffect } from 'react'
import { TrendingUp, Sparkles, Repeat, Check, X as XIcon } from 'lucide-react'
import { detectarRecurrentes } from '../lib/forecast/recurrentes'
import { proyectarSaldo, calcularBaseMensualPorCategoria, generarMesesFuturos } from '../lib/forecast/forecast'
import { Sheet, Button } from '../components/ui/primitives'
import { formatMoney } from '../lib/format'

export function Forecast({ store }) {
  const [showRecurrentes, setShowRecurrentes] = useState(false)
  const [confirmadosOverride, setConfirmadosOverride] = useState(null) // set de firmas confirmadas

  // Detectar recurrentes desde los movimientos
  const detectados = useMemo(() => {
    return detectarRecurrentes(store.state.movimientos, { minOcurrencias: 2 })
  }, [store.state.movimientos])

  // Estado de confirmación de cada recurrente
  const [confirmados, setConfirmados] = useState(() => {
    // Por defecto, todo con confianza > 70 está confirmado
    return new Set(detectados.filter(r => r.confianza >= 70).map(r => r.firma))
  })

  useEffect(() => {
    // Si cambian los detectados (nuevo import), re-sincronizar
    setConfirmados(new Set(detectados.filter(r => r.confianza >= 70).map(r => r.firma)))
  }, [detectados.length])

  const recurrentesConfirmados = useMemo(() => {
    return detectados.filter(r => confirmados.has(r.firma))
  }, [detectados, confirmados])

  // Base mensual por categoría (excluyendo recurrentes)
  const baseMensual = useMemo(() => {
    return calcularBaseMensualPorCategoria(
      store.state.movimientos,
      recurrentesConfirmados,
      store.mesesFinancieros
    )
  }, [store.state.movimientos, recurrentesConfirmados, store.mesesFinancieros])

  // Generar 6 meses futuros
  const mesesFuturos = useMemo(() => {
    return generarMesesFuturos(store.mesesFinancieros, 6)
  }, [store.mesesFinancieros])

  // Proyección
  const proyeccion = useMemo(() => {
    const saldo = store.state.cuenta?.saldoActual
    const fecha = store.state.cuenta?.fechaSaldo
    if (saldo === null || saldo === undefined) return null
    return proyectarSaldo({
      saldoInicial: saldo,
      fechaInicial: fecha,
      mesesFuturos,
      recurrentesConfirmados,
      baseMensualPorCategoria: baseMensual,
      ajustesPorCategoria: store.state.ajustesForecast || {}
    })
  }, [
    store.state.cuenta?.saldoActual,
    store.state.cuenta?.fechaSaldo,
    mesesFuturos,
    recurrentesConfirmados,
    baseMensual,
    store.state.ajustesForecast
  ])

  if (store.state.movimientos.length === 0) {
    return (
      <div className="scroll-area" style={{ flex: 1, padding: '40px 20px', textAlign: 'center' }}>
        <TrendingUp size={36} color="var(--muted)" style={{ marginBottom: 12 }} />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
          Sin datos para proyectar
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: 13 }}>
          Importa un Excel para empezar a ver previsiones
        </p>
      </div>
    )
  }

  return (
    <div className="scroll-area" style={{ flex: 1, padding: '24px 20px' }}>
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 26, fontWeight: 700,
        marginBottom: 4, letterSpacing: '-0.02em'
      }}>Previsión</h1>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
        Proyección de los próximos 6 meses con escenarios
      </p>

      {/* Gráfico de proyección */}
      {proyeccion && (
        <ProjectionChart proyeccion={proyeccion} />
      )}

      {/* Resumen recurrentes */}
      <div style={{
        marginTop: 16,
        padding: 16,
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 14
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Repeat size={14} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: 13 }}>Gastos recurrentes</span>
          </div>
          <button
            onClick={() => setShowRecurrentes(true)}
            style={{
              fontSize: 12, color: 'var(--accent)',
              padding: '4px 10px', borderRadius: 6,
              background: 'var(--accent-soft)',
              fontWeight: 600
            }}
          >
            Gestionar ({recurrentesConfirmados.length})
          </button>
        </div>

        {recurrentesConfirmados.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 240, overflow: 'auto' }}>
            {recurrentesConfirmados.slice(0, 8).map(r => (
              <div key={r.firma} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 4px', fontSize: 12
              }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    fontWeight: 500
                  }}>{r.conceptoEjemplo}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 10, marginTop: 1 }}>
                    {r.frecuencia} · {r.ocurrencias}×
                  </div>
                </div>
                <div className="mono" style={{
                  fontWeight: 600,
                  color: r.importeMedio > 0 ? 'var(--success)' : 'var(--text)'
                }}>
                  {formatMoney(r.importeMedio, { compact: true, withSign: true })}
                </div>
              </div>
            ))}
            {recurrentesConfirmados.length > 8 && (
              <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', padding: 8 }}>
                + {recurrentesConfirmados.length - 8} más
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--muted)', padding: 8 }}>
            Sin recurrentes confirmados. Toca "Gestionar" para ver candidatos.
          </div>
        )}
      </div>

      {/* Escenarios por categoría */}
      {baseMensual.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3 style={{
            fontSize: 13, color: 'var(--muted)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
            fontWeight: 600, marginBottom: 12
          }}>
            Ajusta los escenarios por categoría
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {baseMensual
              .filter(b => Math.abs(b.media) > 1)
              .sort((a, b) => Math.abs(b.media) - Math.abs(a.media))
              .slice(0, 8)
              .map(b => (
                <CategoryForecastRow
                  key={b.categoria}
                  base={b}
                  cat={store.categoriaPorId(b.categoria)}
                  ajuste={store.state.ajustesForecast?.[b.categoria]}
                  onAjuste={(ajuste) => store.setAjusteForecast(b.categoria, ajuste)}
                />
              ))}
          </div>
        </div>
      )}

      {showRecurrentes && (
        <RecurrentesSheet
          detectados={detectados}
          confirmados={confirmados}
          onToggle={(firma) => {
            setConfirmados(prev => {
              const next = new Set(prev)
              if (next.has(firma)) next.delete(firma)
              else next.add(firma)
              return next
            })
          }}
          onClose={() => setShowRecurrentes(false)}
        />
      )}
    </div>
  )
}

function ProjectionChart({ proyeccion }) {
  const { puntos } = proyeccion
  if (puntos.length < 2) return null

  const width = 320
  const height = 180
  const padding = { top: 20, right: 12, bottom: 30, left: 12 }
  const w = width - padding.left - padding.right
  const h = height - padding.top - padding.bottom

  const allVals = puntos.flatMap(p => [p.optimista, p.base, p.pesimista])
  const min = Math.min(...allVals)
  const max = Math.max(...allVals)
  const range = max - min || 1

  const xFor = (i) => padding.left + (i / (puntos.length - 1)) * w
  const yFor = (v) => padding.top + h - ((v - min) / range) * h

  const pathFor = (key) =>
    puntos.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yFor(p[key])}`).join(' ')

  // Banda optimista-pesimista
  const bandPath = [
    `M ${xFor(0)} ${yFor(puntos[0].optimista)}`,
    ...puntos.slice(1).map((p, i) => `L ${xFor(i + 1)} ${yFor(p.optimista)}`),
    ...[...puntos].reverse().map((p, i) => `L ${xFor(puntos.length - 1 - i)} ${yFor(p.pesimista)}`),
    'Z'
  ].join(' ')

  const ultimo = puntos[puntos.length - 1]

  return (
    <div style={{
      padding: 16,
      background: 'linear-gradient(135deg, var(--surface), var(--surface-elevated))',
      border: '1px solid var(--accent)',
      borderRadius: 16,
      boxShadow: '0 0 32px var(--accent-glow)'
    }}>
      <div style={{ marginBottom: 12 }}>
        <div style={{
          fontSize: 11, color: 'var(--muted)',
          textTransform: 'uppercase', letterSpacing: '0.06em',
          fontWeight: 600, marginBottom: 4
        }}>
          Saldo proyectado a {puntos.length - 1} meses
        </div>
        <div className="display mono" style={{
          fontSize: 26, fontWeight: 700,
          color: ultimo.base >= puntos[0].base ? 'var(--success)' : 'var(--danger)'
        }}>
          {formatMoney(ultimo.base)}
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
          Rango: {formatMoney(ultimo.pesimista, { compact: true })} — {formatMoney(ultimo.optimista, { compact: true })}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
        <defs>
          <linearGradient id="bandGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Línea base 0 (saldo inicial) */}
        <line
          x1={padding.left} y1={yFor(puntos[0].base)}
          x2={width - padding.right} y2={yFor(puntos[0].base)}
          stroke="var(--muted)" strokeDasharray="2 4" strokeOpacity="0.3"
        />

        {/* Banda */}
        <path d={bandPath} fill="url(#bandGrad)" />

        {/* Líneas */}
        <path d={pathFor('optimista')} stroke="var(--success)" strokeWidth="1" fill="none" strokeOpacity="0.5" strokeDasharray="3 3" />
        <path d={pathFor('pesimista')} stroke="var(--danger)" strokeWidth="1" fill="none" strokeOpacity="0.5" strokeDasharray="3 3" />
        <path d={pathFor('base')} stroke="var(--accent)" strokeWidth="2" fill="none" style={{
          filter: 'drop-shadow(0 0 4px var(--accent))'
        }} />

        {/* Puntos */}
        {puntos.map((p, i) => (
          <circle key={i} cx={xFor(i)} cy={yFor(p.base)} r={i === 0 || i === puntos.length - 1 ? 4 : 2.5}
            fill="var(--accent)"
            style={{ filter: 'drop-shadow(0 0 4px var(--accent))' }}
          />
        ))}

        {/* Labels eje X */}
        {puntos.map((p, i) => (
          (i === 0 || i === puntos.length - 1 || i === Math.floor(puntos.length / 2)) && (
            <text
              key={`l-${i}`}
              x={xFor(i)} y={height - 8}
              textAnchor={i === 0 ? 'start' : i === puntos.length - 1 ? 'end' : 'middle'}
              fontSize="9" fill="var(--muted)" fontFamily="var(--font-mono)"
            >
              {p.etiqueta?.slice(0, 3).toLowerCase()}
            </text>
          )
        ))}
      </svg>

      <div style={{
        display: 'flex', gap: 12, fontSize: 10, color: 'var(--muted)',
        marginTop: 8
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 2, background: 'var(--accent)' }} />Base
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 1, background: 'var(--success)' }} />Optimista
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 10, height: 1, background: 'var(--danger)' }} />Pesimista
        </span>
      </div>
    </div>
  )
}

function CategoryForecastRow({ base, cat, ajuste, onAjuste }) {
  const currentBase = ajuste?.base ?? base.media
  const currentOpt = ajuste?.optimista ?? base.optimista
  const currentPes = ajuste?.pesimista ?? base.pesimista

  return (
    <div style={{
      padding: 12,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: cat.color, boxShadow: `0 0 6px ${cat.color}88`
        }} />
        <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{cat.nombre}</div>
        <div className="mono" style={{
          fontSize: 13, fontWeight: 600,
          color: currentBase < 0 ? 'var(--text)' : 'var(--success)'
        }}>
          {formatMoney(currentBase, { compact: true, withSign: true })}
        </div>
      </div>
      <input
        type="range"
        min={Math.min(currentPes, currentBase) - Math.abs(currentBase) * 0.5}
        max={Math.max(currentOpt, currentBase) + Math.abs(currentBase) * 0.5}
        value={currentBase}
        step={1}
        onChange={e => onAjuste({
          base: parseFloat(e.target.value),
          optimista: currentOpt,
          pesimista: currentPes
        })}
        style={{
          width: '100%',
          accentColor: 'var(--accent)'
        }}
      />
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        fontSize: 10, color: 'var(--muted)', marginTop: 4,
        fontFamily: 'var(--font-mono)'
      }}>
        <span>peor: {formatMoney(currentPes, { compact: true })}</span>
        <span>mejor: {formatMoney(currentOpt, { compact: true })}</span>
      </div>
    </div>
  )
}

function RecurrentesSheet({ detectados, confirmados, onToggle, onClose }) {
  return (
    <Sheet title="Gestionar recurrentes" onClose={onClose}
      footer={<Button variant="primary" onClick={onClose} style={{ width: '100%' }}>Hecho</Button>}
    >
      <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.5 }}>
        Confirma cuáles son gastos/ingresos recurrentes reales. La proyección los suma cada mes.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {detectados.map(r => {
          const sel = confirmados.has(r.firma)
          return (
            <button
              key={r.firma}
              onClick={() => onToggle(r.firma)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: 12,
                background: sel ? 'var(--accent-soft)' : 'var(--surface)',
                border: sel ? '1px solid var(--accent)' : '1px solid var(--border)',
                borderRadius: 12,
                textAlign: 'left',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{
                width: 22, height: 22, borderRadius: 6,
                border: `2px solid ${sel ? 'var(--accent)' : 'var(--border)'}`,
                background: sel ? 'var(--accent)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                {sel && <Check size={12} color="var(--bg)" strokeWidth={3} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 13, fontWeight: 500,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                }}>{r.conceptoEjemplo}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                  {r.frecuencia} · {r.ocurrencias}× · confianza {r.confianza.toFixed(0)}%
                </div>
              </div>
              <div className="mono" style={{
                fontSize: 13, fontWeight: 600,
                color: r.importeMedio > 0 ? 'var(--success)' : 'var(--text)'
              }}>
                {formatMoney(r.importeMedio, { compact: true, withSign: true })}
              </div>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
