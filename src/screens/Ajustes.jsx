import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, FileSpreadsheet, Calendar, Trash2, Plus } from 'lucide-react'
import { Sheet, Button, Field, inputStyle } from '../components/ui/primitives'
import { formatMoney } from '../lib/format'

export function Ajustes({ store, onImport }) {
  const fileRef = useRef(null)
  const [showNominas, setShowNominas] = useState(false)

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await store.importar(file)
      alert('Datos importados correctamente')
    } catch (err) {
      alert('Error: ' + err.message)
    }
    e.target.value = ''
  }

  const handleReset = () => {
    if (confirm('¿Borrar todos los datos? Esto no se puede deshacer.')) {
      store.resetAll()
    }
  }

  return (
    <div className="scroll-area" style={{ flex: 1, padding: '24px 20px' }}>
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 26, fontWeight: 700,
        marginBottom: 24, letterSpacing: '-0.02em'
      }}>Ajustes</h1>

      <Section title="Datos">
        <Row
          icon={FileSpreadsheet}
          label="Importar Excel del banco"
          hint="Añade más movimientos"
          onClick={onImport}
        />
        <Row
          icon={Calendar}
          label="Nóminas y meses financieros"
          hint={`${(store.state.nominasAncla || []).length} nómina${(store.state.nominasAncla || []).length === 1 ? '' : 's'} configurada${(store.state.nominasAncla || []).length === 1 ? '' : 's'}`}
          onClick={() => setShowNominas(true)}
        />
        <Row
          icon={Download}
          label="Exportar copia de seguridad"
          hint="JSON con todos tus datos"
          onClick={store.exportar}
        />
        <Row
          icon={Upload}
          label="Importar desde JSON"
          hint="Restaura desde un backup"
          onClick={() => fileRef.current?.click()}
        />
        <input
          ref={fileRef} type="file" accept=".json"
          onChange={handleImport} style={{ display: 'none' }}
        />
      </Section>

      <Section title="Avanzado">
        <Row
          icon={RotateCcw}
          label="Restaurar"
          hint="Borra todo y empieza limpio"
          danger
          onClick={handleReset}
        />
      </Section>

      <div style={{
        marginTop: 32, padding: 16, textAlign: 'center',
        fontSize: 12, color: 'var(--dim)'
      }}>
        Finni v2 · {store.state.movimientos.length} movimientos · {store.state.categorias.length} categorías
      </div>

      {showNominas && (
        <NominasSheet store={store} onClose={() => setShowNominas(false)} />
      )}
    </div>
  )
}

function NominasSheet({ store, onClose }) {
  const [adding, setAdding] = useState(false)
  const nominas = [...(store.state.nominasAncla || [])].sort((a, b) => a.fecha.localeCompare(b.fecha))

  return (
    <Sheet
      title="Nóminas ancla"
      onClose={onClose}
      footer={
        <Button variant="primary" onClick={() => setAdding(true)} icon={Plus} style={{ width: '100%' }}>
          Añadir nómina manual
        </Button>
      }
    >
      <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.5 }}>
        Cada nómina define el inicio de un mes financiero. Edita la fecha si no es la correcta.
      </div>

      {nominas.length === 0 ? (
        <div style={{
          padding: 20, textAlign: 'center', color: 'var(--muted)',
          background: 'var(--surface)', borderRadius: 12, fontSize: 13
        }}>
          Sin nóminas configuradas
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {nominas.map((n, i) => {
            const mes = store.mesesFinancieros.find(m => m.anclaNominaId === n.movimientoId || m.id === `mes-${n.fecha}`)
            return (
              <NominaRow
                key={n.id}
                nomina={n}
                mes={mes}
                onUpdate={(updates) => store.updateNominaAncla(n.id, updates)}
                onDelete={() => store.removeNominaAncla(n.id)}
              />
            )
          })}
        </div>
      )}

      {adding && (
        <AddNominaInline
          onCancel={() => setAdding(false)}
          onAdd={(data) => {
            store.addNominaAncla(data)
            setAdding(false)
          }}
        />
      )}
    </Sheet>
  )
}

function NominaRow({ nomina, mes, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [fecha, setFecha] = useState(nomina.fecha)
  const [importe, setImporte] = useState(String(nomina.importe))

  const handleSave = () => {
    const num = parseFloat(importe.replace(',', '.'))
    if (isNaN(num)) return
    onUpdate({ fecha, importe: num })
    setEditing(false)
  }

  return (
    <div style={{
      padding: 12,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12
    }}>
      {!editing ? (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="mono" style={{ fontSize: 14, fontWeight: 600 }}>
              {nomina.fecha}
            </div>
            <div style={{
              fontSize: 11, color: 'var(--muted)', marginTop: 2,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
            }}>
              {mes ? `→ ${mes.nombre}` : (nomina.concepto?.slice(0, 30) || 'Nómina')}
            </div>
          </div>
          <div className="mono" style={{ fontSize: 13, fontWeight: 600, color: 'var(--success)' }}>
            {formatMoney(nomina.importe, { compact: true })}
          </div>
          <button onClick={() => setEditing(true)} style={{
            padding: 6, color: 'var(--muted)', fontSize: 11
          }}>Editar</button>
          <button onClick={onDelete} style={{
            padding: 6, color: 'var(--danger)', display: 'flex'
          }}><Trash2 size={14} /></button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input type="date" value={fecha} onChange={e => setFecha(e.target.value)}
            style={{ ...inputStyle, padding: '8px 12px' }} />
          <input type="number" value={importe} onChange={e => setImporte(e.target.value)}
            style={{ ...inputStyle, padding: '8px 12px', fontFamily: 'var(--font-mono)' }} />
          <div style={{ display: 'flex', gap: 6 }}>
            <Button variant="secondary" size="sm" onClick={() => setEditing(false)} style={{ flex: 1 }}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} style={{ flex: 1 }}>
              Guardar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function AddNominaInline({ onCancel, onAdd }) {
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10))
  const [importe, setImporte] = useState('')
  const [concepto, setConcepto] = useState('Nómina')

  const handleAdd = () => {
    const num = parseFloat(importe.replace(',', '.'))
    if (isNaN(num) || num <= 0) return
    onAdd({ fecha, importe: num, concepto: concepto.trim() })
  }

  return (
    <div style={{
      marginTop: 16, padding: 14,
      background: 'var(--accent-soft)',
      border: '1px solid var(--accent)',
      borderRadius: 12
    }}>
      <Field label="Fecha">
        <input type="date" value={fecha} onChange={e => setFecha(e.target.value)}
          style={{ ...inputStyle, padding: '10px 12px' }} />
      </Field>
      <Field label="Importe (€)">
        <input type="number" inputMode="decimal" value={importe} onChange={e => setImporte(e.target.value)}
          placeholder="0,00" style={{ ...inputStyle, padding: '10px 12px', fontFamily: 'var(--font-mono)' }} />
      </Field>
      <Field label="Concepto">
        <input value={concepto} onChange={e => setConcepto(e.target.value)}
          style={{ ...inputStyle, padding: '10px 12px' }} />
      </Field>
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <Button variant="secondary" size="sm" onClick={onCancel} style={{ flex: 1 }}>Cancelar</Button>
        <Button variant="primary" size="sm" onClick={handleAdd} style={{ flex: 1 }}>Añadir</Button>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <h2 style={{
        fontSize: 12, color: 'var(--muted)',
        textTransform: 'uppercase', letterSpacing: '0.08em',
        fontWeight: 600, marginBottom: 10, padding: '0 4px'
      }}>{title}</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</div>
    </div>
  )
}

function Row({ icon: Icon, label, hint, onClick, disabled, danger }) {
  return (
    <button
      onClick={onClick} disabled={disabled}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        padding: '14px 16px',
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 12, textAlign: 'left',
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer'
      }}
    >
      <div style={{
        width: 36, height: 36, borderRadius: 10,
        background: danger ? 'var(--danger-soft)' : 'var(--accent-soft)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0
      }}>
        <Icon size={16} color={danger ? 'var(--danger)' : 'var(--accent)'} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 14, fontWeight: 600,
          color: danger ? 'var(--danger)' : 'var(--text)',
          marginBottom: 2
        }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{hint}</div>
      </div>
    </button>
  )
}
