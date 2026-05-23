import { useMemo, useState } from 'react'
import { TrendingUp, TrendingDown, Wallet, PieChart, BarChart3 } from 'lucide-react'
import { FinMesSelector } from '../components/layout/FinMesSelector'
import { HorizontalBarChart } from '../components/dashboard/HorizontalBarChart'
import { EvolutionChart } from '../components/dashboard/EvolutionChart'
import { DonutChart } from '../components/dashboard/DonutChart'
import { CategoryDetailSheet } from '../components/dashboard/CategoryDetailSheet'
import { formatMoney } from '../lib/format'

export function Dashboard({ store, mes, setMes, onImport }) {
  const [chartView, setChartView] = useState('barras') // 'barras' | 'donut'
  const [selectedCat, setSelectedCat] = useState(null)

  const movs = mes ? store.movimientosPorMes(mes) : []
  const saldoCuenta = store.state.cuenta?.saldoActual
  const fechaSaldo = store.state.cuenta?.fechaSaldo

  const { ingresos, gastos, balance, porCategoria } = useMemo(() => {
    let ing = 0, gas = 0
    const cats = {}
    for (const m of movs) {
      if (m.importe > 0) ing += m.importe
      else gas += Math.abs(m.importe)
      const cid = m.categoria || 'sin-clasificar'
      cats[cid] = (cats[cid] || 0) + Math.abs(m.importe)
    }
    return {
      ingresos: ing,
      gastos: gas,
      balance: ing - gas,
      porCategoria: Object.entries(cats)
        .map(([id, total]) => ({ id, total, cat: store.categoriaPorId(id) }))
        .filter(x => x.cat?.tipo !== 'ingreso')
        .map(x => {
          const prev = mes ? store.state.previsiones.find(p =>
            p.categoria === x.id && p.mes === mes.clave
          ) : null
          return {
            ...x,
            prevision: prev?.base,
            porcentaje: prev?.base ? (x.total / prev.base) * 100 : null
          }
        })
        .sort((a, b) => b.total - a.total)
    }
  }, [movs, store, mes])

  const previsionTotal = useMemo(() => {
    if (!mes) return 0
    return store.state.previsiones
      .filter(p => p.mes === mes.clave)
      .reduce((acc, p) => {
        const cat = store.categoriaPorId(p.categoria)
        return cat?.tipo === 'ingreso' ? acc : acc + p.base
      }, 0)
  }, [store.state.previsiones, mes, store])

  const porcentajeGastado = previsionTotal > 0 ? (gastos / previsionTotal) * 100 : 0

  // Últimos 6 meses para evolución
  const ultimosMeses = useMemo(() => {
    if (!mes) return []
    const idx = store.mesesFinancieros.findIndex(m => m.id === mes.id)
    const desde = Math.max(0, idx - 5)
    return store.mesesFinancieros.slice(desde, idx + 1)
  }, [store.mesesFinancieros, mes])

  if (!mes) {
    return (
      <div className="scroll-area" style={{ flex: 1, padding: '0 20px 20px' }}>
        <div style={{
          marginTop: 40, padding: 32,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          textAlign: 'center'
        }}>
          <Wallet size={36} color="var(--muted)" style={{ marginBottom: 12 }} />
          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 18, fontWeight: 600,
            marginBottom: 8
          }}>Configura tus meses financieros</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.5 }}>
            Importa un Excel para detectar tus nóminas y construir el calendario.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="scroll-area" style={{ flex: 1, padding: '0 20px 20px' }}>
      <FinMesSelector
        meses={store.mesesFinancieros}
        mesActual={mes}
        onChange={setMes}
      />

      {/* Saldo principal */}
      {saldoCuenta !== null && saldoCuenta !== undefined ? (
        <div style={{
          marginTop: 12,
          padding: '28px 24px',
          background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-elevated) 100%)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          position: 'relative', overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute', top: -40, right: -40,
            width: 180, height: 180,
            background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />
          <div style={{
            fontSize: 12, color: 'var(--muted)',
            textTransform: 'uppercase', letterSpacing: '0.08em',
            fontWeight: 600, marginBottom: 8
          }}>Saldo de la cuenta</div>
          <div className="display mono" style={{
            fontSize: 44, fontWeight: 700,
            color: 'var(--text)', lineHeight: 1.1
          }}>{formatMoney(saldoCuenta)}</div>
          <div style={{ marginTop: 6, fontSize: 13, color: 'var(--muted)' }}>
            Actualizado el {fechaSaldo}
            <span style={{ marginLeft: 8, opacity: 0.5 }}>·</span>
            <span style={{
              marginLeft: 8,
              color: balance >= 0 ? 'var(--success)' : 'var(--danger)',
              fontWeight: 600
            }}>
              {formatMoney(balance, { withSign: true })} este mes
            </span>
          </div>
        </div>
      ) : (
        <div style={{
          marginTop: 12,
          padding: '28px 24px',
          background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-elevated) 100%)',
          border: '1px solid var(--border)',
          borderRadius: 20
        }}>
          <div style={{
            fontSize: 12, color: 'var(--muted)',
            textTransform: 'uppercase', letterSpacing: '0.08em',
            fontWeight: 600, marginBottom: 8
          }}>Balance del mes</div>
          <div className="display mono" style={{
            fontSize: 44, fontWeight: 700,
            color: balance >= 0 ? 'var(--text)' : 'var(--danger)',
            lineHeight: 1.1
          }}>{formatMoney(balance, { withSign: true })}</div>
        </div>
      )}

      {/* Stats */}
      <div style={{
        marginTop: 12,
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12
      }}>
        <StatCard icon={TrendingUp} label="Ingresos" value={ingresos}
          color="var(--success)" bg="var(--success-soft)" />
        <StatCard icon={TrendingDown} label="Gastos" value={gastos}
          color="var(--danger)" bg="var(--danger-soft)" />
      </div>

      {/* Progreso */}
      {previsionTotal > 0 && (
        <div style={{
          marginTop: 12, padding: 20,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 16
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'baseline', marginBottom: 12
          }}>
            <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 500 }}>
              Presupuesto del mes
            </div>
            <div className="mono" style={{
              fontSize: 13,
              color: porcentajeGastado > 100 ? 'var(--danger)' : 'var(--text)',
              fontWeight: 600
            }}>
              {formatMoney(gastos, { compact: true })} / {formatMoney(previsionTotal, { compact: true })}
            </div>
          </div>
          <ProgressBar percent={porcentajeGastado} />
        </div>
      )}

      {/* Gráfico evolución últimos meses */}
      {ultimosMeses.length >= 2 && (
        <div style={{ marginTop: 24 }}>
          <SectionTitle>Evolución últimos meses</SectionTitle>
          <EvolutionChart meses={ultimosMeses} store={store} />
        </div>
      )}

      {/* Switch entre barras y donut */}
      {porCategoria.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
            padding: '0 4px'
          }}>
            <h2 style={{
              fontFamily: 'var(--font-display)',
              fontSize: 15, fontWeight: 600,
              color: 'var(--muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>Gasto por categoría</h2>
            <div style={{
              display: 'flex',
              background: 'var(--surface)',
              borderRadius: 8,
              padding: 2,
              gap: 2,
              border: '1px solid var(--border)'
            }}>
              <button
                onClick={() => setChartView('barras')}
                style={{
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: chartView === 'barras' ? 'var(--accent-soft)' : 'transparent',
                  color: chartView === 'barras' ? 'var(--accent)' : 'var(--muted)',
                  display: 'flex', alignItems: 'center'
                }}
                aria-label="Vista barras"
              ><BarChart3 size={14} /></button>
              <button
                onClick={() => setChartView('donut')}
                style={{
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: chartView === 'donut' ? 'var(--accent-soft)' : 'transparent',
                  color: chartView === 'donut' ? 'var(--accent)' : 'var(--muted)',
                  display: 'flex', alignItems: 'center'
                }}
                aria-label="Vista donut"
              ><PieChart size={14} /></button>
            </div>
          </div>

          {chartView === 'barras' ? (
            <HorizontalBarChart
              data={porCategoria}
              onSelectCategory={(cat) => setSelectedCat(cat)}
            />
          ) : (
            <DonutChart
              data={porCategoria}
              total={gastos}
              onSelectCategory={(cat) => setSelectedCat(cat)}
            />
          )}
        </div>
      )}

      {movs.length === 0 && <EmptyState mes={mes} onImport={onImport} />}

      {selectedCat && (
        <CategoryDetailSheet
          store={store}
          categoria={selectedCat}
          mes={mes}
          onClose={() => setSelectedCat(null)}
        />
      )}
    </div>
  )
}

function SectionTitle({ children }) {
  return (
    <h2 style={{
      fontFamily: 'var(--font-display)',
      fontSize: 15, fontWeight: 600,
      color: 'var(--muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      marginBottom: 12,
      padding: '0 4px'
    }}>{children}</h2>
  )
}

function StatCard({ icon: Icon, label, value, color, bg }) {
  return (
    <div style={{
      padding: 16,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 16
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 10,
        background: bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 12
      }}>
        <Icon size={16} color={color} strokeWidth={2.5} />
      </div>
      <div style={{
        fontSize: 11, color: 'var(--muted)',
        textTransform: 'uppercase', letterSpacing: '0.06em',
        fontWeight: 600, marginBottom: 4
      }}>{label}</div>
      <div className="mono" style={{ fontSize: 20, fontWeight: 600 }}>
        {formatMoney(value, { compact: true })}
      </div>
    </div>
  )
}

function ProgressBar({ percent }) {
  const clamped = Math.min(percent, 100)
  const overflow = percent > 100
  return (
    <div style={{
      height: 8, background: 'var(--bg)',
      borderRadius: 4, overflow: 'hidden'
    }}>
      <div style={{
        height: '100%', width: `${clamped}%`,
        background: overflow
          ? 'linear-gradient(90deg, var(--accent) 0%, var(--danger) 100%)'
          : 'linear-gradient(90deg, var(--accent-strong) 0%, var(--accent) 100%)',
        borderRadius: 4,
        boxShadow: overflow ? '0 0 12px var(--danger)' : '0 0 12px var(--accent-glow)',
        transition: 'width 0.5s cubic-bezier(0.2, 0.9, 0.3, 1)'
      }} />
    </div>
  )
}

function EmptyState({ mes, onImport }) {
  return (
    <div style={{
      marginTop: 32, textAlign: 'center', padding: 24,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 16
    }}>
      <Wallet size={36} color="var(--muted)" style={{ marginBottom: 12 }} />
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: 16, fontWeight: 600, marginBottom: 6
      }}>
        Sin movimientos en {mes.nombre.toLowerCase()}
      </div>
      {onImport && (
        <button
          onClick={onImport}
          style={{
            marginTop: 12,
            padding: '10px 18px',
            borderRadius: 10,
            fontSize: 13, fontWeight: 600,
            color: 'var(--accent)',
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent)'
          }}
        >Importar Excel</button>
      )}
    </div>
  )
}
