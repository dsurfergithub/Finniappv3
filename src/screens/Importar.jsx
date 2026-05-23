import { useState, useRef } from 'react'
import { Upload, CheckCircle2, AlertCircle, ArrowRight, X, Calendar } from 'lucide-react'
import { parseExcel } from '../lib/excel/parser'
import { Sheet, Button, Field, inputStyle } from '../components/ui/primitives'
import { formatMoney } from '../lib/format'
import { construirMesesFinancieros, nombrarMesAutomatico } from '../lib/finmes/finmes'

export function Importar({ store, onDone }) {
  const [stage, setStage] = useState('upload') // upload | parsing | preview | nominas | done | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [selectedNominas, setSelectedNominas] = useState(new Set())  // ids de items
  const fileRef = useRef(null)

  const handleFile = async (file) => {
    if (!file) return
    setStage('parsing')
    setError(null)
    try {
      const parsed = await parseExcel(file, store.state)
      setResult(parsed)
      // Pre-seleccionar el candidato más probable (mayor importe medio)
      if (parsed.candidatosNomina?.length > 0) {
        const best = parsed.candidatosNomina[0]
        const all = new Set(best.items.map(i => i.movimientoId))
        setSelectedNominas(all)
      }
      setStage('preview')
    } catch (e) {
      console.error(e)
      setError(e.message || 'Error al leer el archivo')
      setStage('error')
    }
  }

  const handleConfirm = () => {
    if (!result) return

    // Construir nóminas ancla a partir de la selección
    const itemsSeleccionados = []
    for (const c of (result.candidatosNomina || [])) {
      for (const item of c.items) {
        if (selectedNominas.has(item.movimientoId)) {
          itemsSeleccionados.push(item)
        }
      }
    }

    const nominasAncla = itemsSeleccionados.map(item => ({
      id: crypto.randomUUID(),
      fecha: item.fecha,
      importe: item.importe,
      concepto: item.concepto,
      movimientoId: item.movimientoId
    }))

    store.bulkImport({
      movimientos: result.movimientosNuevos,
      categorias: result.categoriasNuevas,
      saldoActual: result.saldoActual,
      fechaSaldoActual: result.fechaSaldoActual,
      banco: result.banco,
      nominasAncla
    })

    setStage('done')
    setTimeout(() => { onDone?.() }, 1400)
  }

  return (
    <div className="scroll-area" style={{ flex: 1, padding: '24px 20px' }}>
      {stage === 'upload' && <UploadView onPick={() => fileRef.current?.click()} />}

      {stage === 'parsing' && (
        <CenterMessage>
          <div className="spin" style={{
            width: 40, height: 40, borderRadius: '50%',
            border: '3px solid var(--border)',
            borderTopColor: 'var(--accent)',
            margin: '0 auto 16px'
          }} />
          <div style={{ fontSize: 15, color: 'var(--muted)' }}>Leyendo movimientos...</div>
        </CenterMessage>
      )}

      {stage === 'preview' && result && (
        <PreviewView
          result={result}
          onNext={() => setStage('nominas')}
          onCancel={() => setStage('upload')}
        />
      )}

      {stage === 'nominas' && result && (
        <NominasStep
          result={result}
          selected={selectedNominas}
          setSelected={setSelectedNominas}
          onConfirm={handleConfirm}
          onBack={() => setStage('preview')}
        />
      )}

      {stage === 'done' && result && (
        <CenterMessage>
          <CheckCircle2 size={48} color="var(--success)" style={{ marginBottom: 16 }} />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 600, marginBottom: 8 }}>
            ¡Listo!
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 14 }}>
            {result.stats.nuevos} movimientos importados
          </div>
        </CenterMessage>
      )}

      {stage === 'error' && (
        <CenterMessage>
          <AlertCircle size={40} color="var(--danger)" style={{ marginBottom: 16 }} />
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
            No se pudo leer el archivo
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>{error}</div>
          <Button variant="primary" onClick={() => setStage('upload')}>
            Probar con otro archivo
          </Button>
        </CenterMessage>
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".xls,.xlsx"
        onChange={e => handleFile(e.target.files?.[0])}
        style={{ display: 'none' }}
      />

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin 0.8s linear infinite; }
      `}</style>
    </div>
  )
}

function UploadView({ onPick }) {
  return (
    <div>
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 28, fontWeight: 700,
        letterSpacing: '-0.02em', marginBottom: 6
      }}>Importar Excel</h1>
      <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 28, lineHeight: 1.5 }}>
        Sube el extracto de tu banco. Por ahora reconocemos CaixaBank.
      </p>

      <button
        onClick={onPick}
        style={{
          width: '100%', padding: '40px 24px',
          background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-elevated) 100%)',
          border: '2px dashed var(--border)',
          borderRadius: 20,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 12,
          transition: 'all 0.2s ease'
        }}
      >
        <div style={{
          width: 56, height: 56, borderRadius: 16,
          background: 'var(--accent-soft)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 24px var(--accent-glow)'
        }}>
          <Upload size={24} color="var(--accent)" />
        </div>
        <div style={{ fontWeight: 600, fontSize: 16 }}>Selecciona archivo .xls o .xlsx</div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>Nunca sale de tu dispositivo</div>
      </button>
    </div>
  )
}

function PreviewView({ result, onNext, onCancel }) {
  const { stats, categoriasNuevas, saldoActual, fechaSaldoActual, movimientosNuevos } = result
  const ingresos = movimientosNuevos.filter(m => m.importe > 0).reduce((a, m) => a + m.importe, 0)
  const gastos = movimientosNuevos.filter(m => m.importe < 0).reduce((a, m) => a + Math.abs(m.importe), 0)

  return (
    <div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        fontSize: 11, color: 'var(--muted)',
        textTransform: 'uppercase', letterSpacing: '0.06em',
        fontWeight: 600, marginBottom: 8
      }}>
        Paso 1 de 2
        <div style={{
          flex: 1, height: 2, background: 'var(--border)', borderRadius: 1,
          maxWidth: 100, marginLeft: 4
        }}>
          <div style={{
            height: '100%', width: '50%',
            background: 'var(--accent)', borderRadius: 1,
            boxShadow: '0 0 8px var(--accent-glow)'
          }} />
        </div>
      </div>
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 22, fontWeight: 700,
        marginBottom: 4, letterSpacing: '-0.02em'
      }}>Revisar movimientos</h1>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
        Lo que Finni encontró en tu archivo
      </p>

      <div style={{
        padding: 20,
        background: 'linear-gradient(135deg, var(--surface), var(--surface-elevated))',
        border: '1px solid var(--accent)',
        borderRadius: 16,
        marginBottom: 12,
        boxShadow: '0 0 24px var(--accent-glow)'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <div style={{
              fontSize: 11, color: 'var(--muted)',
              textTransform: 'uppercase', letterSpacing: '0.06em',
              fontWeight: 600, marginBottom: 4
            }}>Nuevos</div>
            <div className="mono display" style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent)' }}>
              {stats.nuevos}
            </div>
          </div>
          <div>
            <div style={{
              fontSize: 11, color: 'var(--muted)',
              textTransform: 'uppercase', letterSpacing: '0.06em',
              fontWeight: 600, marginBottom: 4
            }}>Categorías</div>
            <div className="mono display" style={{ fontSize: 28, fontWeight: 700 }}>
              {stats.categoriasAuto}
            </div>
          </div>
        </div>
        {saldoActual !== null && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{
              fontSize: 11, color: 'var(--muted)',
              textTransform: 'uppercase', letterSpacing: '0.06em',
              fontWeight: 600, marginBottom: 4
            }}>Saldo a {fechaSaldoActual}</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 600 }}>
              {formatMoney(saldoActual)}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <MiniStat label="Ingresos" value={formatMoney(ingresos, { compact: true })} color="var(--success)" />
        <MiniStat label="Gastos" value={formatMoney(gastos, { compact: true })} color="var(--danger)" />
      </div>

      {stats.duplicados > 0 && (
        <div style={{
          padding: '10px 14px',
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 10, fontSize: 13, color: 'var(--muted)',
          marginBottom: 12,
          display: 'flex', alignItems: 'center', gap: 8
        }}>
          <AlertCircle size={14} />
          <span>{stats.duplicados} duplicados se saltarán</span>
        </div>
      )}

      <div style={{ marginTop: 20, marginBottom: 24 }}>
        <div style={{
          fontSize: 12, color: 'var(--muted)',
          textTransform: 'uppercase', letterSpacing: '0.06em',
          fontWeight: 600, marginBottom: 10
        }}>Categorías detectadas</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {categoriasNuevas.map(cat => (
            <div key={cat.id} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 10px',
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 99, fontSize: 12, fontWeight: 500
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: '50%',
                background: cat.color, boxShadow: `0 0 8px ${cat.color}88`
              }} />
              {cat.nombre}
            </div>
          ))}
        </div>
      </div>

      <div style={{
        position: 'sticky', bottom: 0,
        background: 'linear-gradient(180deg, transparent, var(--bg) 30%)',
        paddingTop: 20, paddingBottom: 8,
        marginLeft: -20, marginRight: -20,
        paddingLeft: 20, paddingRight: 20,
        display: 'flex', gap: 8
      }}>
        <Button variant="secondary" onClick={onCancel} style={{ flex: 1 }}>
          <X size={16} />Cancelar
        </Button>
        <Button variant="primary" onClick={onNext} style={{ flex: 2 }}>
          Siguiente<ArrowRight size={16} />
        </Button>
      </div>
    </div>
  )
}

function NominasStep({ result, selected, setSelected, onConfirm, onBack }) {
  const candidatos = result.candidatosNomina || []
  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Pre-cálculo de meses financieros con la selección actual
  const itemsSeleccionados = []
  for (const c of candidatos) {
    for (const item of c.items) {
      if (selected.has(item.movimientoId)) {
        itemsSeleccionados.push(item)
      }
    }
  }
  const nominasParaPreview = itemsSeleccionados.map(item => ({
    fecha: item.fecha,
    importe: item.importe,
    concepto: item.concepto
  }))
  const mesesPreview = construirMesesFinancieros(nominasParaPreview)

  return (
    <div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        fontSize: 11, color: 'var(--muted)',
        textTransform: 'uppercase', letterSpacing: '0.06em',
        fontWeight: 600, marginBottom: 8
      }}>
        Paso 2 de 2
        <div style={{
          flex: 1, height: 2, background: 'var(--border)', borderRadius: 1,
          maxWidth: 100, marginLeft: 4
        }}>
          <div style={{
            height: '100%', width: '100%',
            background: 'var(--accent)', borderRadius: 1,
            boxShadow: '0 0 8px var(--accent-glow)'
          }} />
        </div>
      </div>
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 22, fontWeight: 700,
        marginBottom: 4, letterSpacing: '-0.02em'
      }}>Confirma tus nóminas</h1>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20, lineHeight: 1.5 }}>
        Cada nómina marca el inicio de un mes financiero. Si cobras el último viernes,
        el mes empieza ese día y termina el día antes de la siguiente nómina.
      </p>

      {candidatos.length === 0 ? (
        <div style={{
          padding: 20, background: 'var(--surface)',
          border: '1px solid var(--border)', borderRadius: 14,
          fontSize: 14, color: 'var(--muted)', textAlign: 'center'
        }}>
          No se detectaron ingresos recurrentes. Puedes añadir nóminas manualmente en Ajustes después.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {candidatos.map((c, i) => (
            <div key={c.firma} style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '12px 14px',
                background: 'var(--surface-elevated)',
                borderBottom: '1px solid var(--border)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontSize: 13, fontWeight: 600,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                  }}>{c.conceptoEjemplo}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                    {c.ocurrencias} ingreso{c.ocurrencias > 1 ? 's' : ''} · media {formatMoney(c.importeMedio, { compact: true })}
                  </div>
                </div>
              </div>
              <div style={{ padding: 8 }}>
                {c.items.map(item => {
                  const isSel = selected.has(item.movimientoId)
                  return (
                    <button
                      key={item.movimientoId}
                      onClick={() => toggle(item.movimientoId)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 10px',
                        width: '100%',
                        textAlign: 'left',
                        borderRadius: 8,
                        background: isSel ? 'var(--accent-soft)' : 'transparent',
                        transition: 'background 0.15s ease',
                        marginBottom: 2
                      }}
                    >
                      <div style={{
                        width: 18, height: 18, borderRadius: 5,
                        border: `2px solid ${isSel ? 'var(--accent)' : 'var(--border)'}`,
                        background: isSel ? 'var(--accent)' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {isSel && (
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontSize: 13, fontWeight: 500,
                          fontFamily: 'var(--font-mono)'
                        }}>{item.fecha}</div>
                      </div>
                      <div className="mono" style={{
                        fontSize: 13, fontWeight: 600, color: 'var(--success)'
                      }}>{formatMoney(item.importe, { compact: true })}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview de meses financieros */}
      {mesesPreview.length > 0 && (
        <div style={{
          marginTop: 20,
          padding: 16,
          background: 'var(--accent-soft)',
          border: '1px solid var(--accent)',
          borderRadius: 14
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: 12, color: 'var(--accent)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
            fontWeight: 700, marginBottom: 12
          }}>
            <Calendar size={12} />
            Meses financieros que se crearán
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {mesesPreview.map(m => (
              <div key={m.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '6px 0',
                fontSize: 13
              }}>
                <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{m.nombre.toLowerCase()}</span>
                <span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>
                  {m.inicio.slice(8,10)}/{m.inicio.slice(5,7)} → {m.fin.slice(8,10)}/{m.fin.slice(5,7)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{
        position: 'sticky', bottom: 0,
        background: 'linear-gradient(180deg, transparent, var(--bg) 30%)',
        paddingTop: 20, paddingBottom: 8,
        marginLeft: -20, marginRight: -20,
        paddingLeft: 20, paddingRight: 20,
        display: 'flex', gap: 8
      }}>
        <Button variant="secondary" onClick={onBack} style={{ flex: 1 }}>
          Atrás
        </Button>
        <Button variant="primary" onClick={onConfirm} style={{ flex: 2 }}>
          Importar todo<ArrowRight size={16} />
        </Button>
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{
      padding: 14, background: 'var(--surface)',
      border: '1px solid var(--border)', borderRadius: 12
    }}>
      <div style={{
        fontSize: 11, color: 'var(--muted)',
        textTransform: 'uppercase', letterSpacing: '0.06em',
        fontWeight: 600, marginBottom: 6
      }}>{label}</div>
      <div className="mono" style={{ fontSize: 18, fontWeight: 600, color }}>{value}</div>
    </div>
  )
}

function CenterMessage({ children }) {
  return (
    <div style={{
      minHeight: 'calc(100dvh - 200px)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      textAlign: 'center', padding: 20
    }}>{children}</div>
  )
}
