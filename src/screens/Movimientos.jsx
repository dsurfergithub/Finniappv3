import { useState, useMemo } from 'react'
import { Plus, Search, X, CheckSquare, Tag, Trash2, FolderInput } from 'lucide-react'
import { FinMesSelector } from '../components/layout/FinMesSelector'
import { Sheet, Button, Field, inputStyle, CategoryIcon } from '../components/ui/primitives'
import { formatMoney, formatDayMonth } from '../lib/format'

export function Movimientos({ store, mes, setMes }) {
  const [query, setQuery] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [selectionMode, setSelectionMode] = useState(false)
  const [selected, setSelected] = useState(new Set())
  const [editing, setEditing] = useState(null)  // movimiento siendo editado

  const movs = mes ? store.movimientosPorMes(mes) : []

  const filtered = useMemo(() => {
    if (!query.trim()) return movs
    const q = query.toLowerCase()
    return movs.filter(m =>
      m.concepto.toLowerCase().includes(q) ||
      store.categoriaPorId(m.categoria)?.nombre.toLowerCase().includes(q) ||
      (m.tags || []).some(t => t.toLowerCase().includes(q))
    )
  }, [movs, query, store])

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const exitSelectionMode = () => {
    setSelectionMode(false)
    setSelected(new Set())
  }

  if (!mes) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
        Configura tus meses financieros importando un Excel.
      </div>
    )
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {selectionMode ? (
        <SelectionBar
          count={selected.size}
          onCancel={exitSelectionMode}
          onCategorize={() => setEditing({ bulkIds: Array.from(selected) })}
          onDelete={() => {
            for (const id of selected) store.deleteMovimiento(id)
            exitSelectionMode()
          }}
        />
      ) : (
        <div style={{ padding: '0 20px' }}>
          <FinMesSelector
            meses={store.mesesFinancieros}
            mesActual={mes}
            onChange={setMes}
          />
          <div style={{
            marginTop: 4, marginBottom: 12,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 14px',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12
          }}>
            <Search size={16} color="var(--muted)" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar concepto, categoría o tag"
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                fontSize: 15, color: 'var(--text)'
              }}
            />
            {query && (
              <button onClick={() => setQuery('')}
                style={{ display: 'flex', color: 'var(--muted)' }}>
                <X size={16} />
              </button>
            )}
            <button
              onClick={() => setSelectionMode(true)}
              aria-label="Selección múltiple"
              style={{
                display: 'flex',
                color: 'var(--muted)',
                padding: '4px 6px',
                borderRadius: 6
              }}
            ><CheckSquare size={16} /></button>
          </div>
        </div>
      )}

      <div className="scroll-area" style={{ flex: 1, padding: '0 20px 20px' }}>
        {filtered.length === 0 ? (
          <div style={{
            marginTop: 60, textAlign: 'center',
            color: 'var(--muted)', fontSize: 14
          }}>
            {query ? 'Sin resultados' : 'Sin movimientos en este mes'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filtered.map(m => (
              <MovimientoItem
                key={m.id}
                mov={m}
                cat={store.categoriaPorId(m.categoria)}
                selectionMode={selectionMode}
                selected={selected.has(m.id)}
                onSelect={() => toggleSelect(m.id)}
                onEdit={() => setEditing({ mov: m })}
              />
            ))}
          </div>
        )}
      </div>

      {!selectionMode && (
        <button
          onClick={() => setShowAdd(true)}
          aria-label="Añadir movimiento"
          style={fabStyle}
          onTouchStart={e => e.currentTarget.style.transform = 'scale(0.94)'}
          onTouchEnd={e => e.currentTarget.style.transform = 'scale(1)'}
        ><Plus size={26} strokeWidth={2.5} /></button>
      )}

      {showAdd && (
        <AddMovimientoSheet
          store={store} mes={mes}
          onClose={() => setShowAdd(false)}
        />
      )}

      {editing && (
        <EditMovimientoSheet
          store={store}
          mov={editing.mov}
          bulkIds={editing.bulkIds}
          onClose={() => {
            setEditing(null)
            if (editing.bulkIds) exitSelectionMode()
          }}
        />
      )}
    </div>
  )
}

function MovimientoItem({ mov, cat, selectionMode, selected, onSelect, onEdit }) {
  const esIngreso = mov.importe > 0
  return (
    <div
      onClick={() => selectionMode ? onSelect() : onEdit()}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '12px 14px',
        background: selected ? 'var(--accent-soft)' : 'var(--surface)',
        border: selected ? '1px solid var(--accent)' : '1px solid var(--border)',
        borderRadius: 12,
        gap: 12,
        cursor: 'pointer',
        transition: 'border-color 0.15s ease'
      }}
    >
      {selectionMode && (
        <div style={{
          width: 22, height: 22, borderRadius: 6,
          border: `2px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
          background: selected ? 'var(--accent)' : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0
        }}>
          {selected && (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6L5 9L10 3" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      )}

      <div style={{
        width: 4, alignSelf: 'stretch',
        background: cat?.color || 'var(--muted)',
        borderRadius: 2,
        boxShadow: `0 0 8px ${cat?.color || 'var(--muted)'}55`
      }} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 14, fontWeight: 500,
          whiteSpace: 'nowrap',
          overflow: 'hidden', textOverflow: 'ellipsis'
        }}>{mov.concepto}</div>
        <div style={{
          fontSize: 12, color: 'var(--muted)',
          marginTop: 2,
          display: 'flex', gap: 6, alignItems: 'center',
          flexWrap: 'wrap'
        }}>
          <span>{formatDayMonth(mov.fecha)}</span>
          <span style={{ opacity: 0.4 }}>·</span>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4
          }}>
            {cat?.icono && <CategoryIcon name={cat.icono} color={cat.color} size={10} />}
            {cat?.nombre || 'Sin clasificar'}
          </span>
          {(mov.tags || []).map(t => (
            <span key={t} style={{
              padding: '1px 6px',
              fontSize: 10,
              borderRadius: 4,
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              fontWeight: 600
            }}>#{t}</span>
          ))}
        </div>
      </div>

      <div className="mono" style={{
        fontSize: 15, fontWeight: 600,
        color: esIngreso ? 'var(--success)' : 'var(--text)'
      }}>{formatMoney(mov.importe, { withSign: true })}</div>
    </div>
  )
}

function SelectionBar({ count, onCancel, onCategorize, onDelete }) {
  return (
    <div style={{
      padding: 'calc(8px + var(--safe-top)) 16px 12px',
      background: 'var(--surface-elevated)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }}>
      <button onClick={onCancel} style={{
        padding: 8, color: 'var(--muted)', fontSize: 14
      }}>Cancelar</button>
      <div style={{
        flex: 1, textAlign: 'center',
        fontFamily: 'var(--font-display)',
        fontWeight: 600
      }}>
        {count} seleccionado{count !== 1 ? 's' : ''}
      </div>
      <Button
        variant="accent" size="sm"
        icon={FolderInput}
        onClick={onCategorize}
        disabled={count === 0}
        style={{ opacity: count === 0 ? 0.5 : 1 }}
      >Categorizar</Button>
      <Button
        variant="ghost" size="sm"
        onClick={onDelete}
        disabled={count === 0}
        style={{
          color: 'var(--danger)',
          opacity: count === 0 ? 0.5 : 1
        }}
      ><Trash2 size={14} /></Button>
    </div>
  )
}

function AddMovimientoSheet({ store, mes, onClose }) {
  const [concepto, setConcepto] = useState('')
  const [importe, setImporte] = useState('')
  const [tipo, setTipo] = useState('gasto')
  const [categoria, setCategoria] = useState(store.state.categorias.find(c => c.tipo === 'gasto')?.id || 'sin-clasificar')
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10))

  const categoriasFiltradas = store.state.categorias.filter(c =>
    c.tipo === tipo || c.tipo === 'ambos'
  )

  const handleSubmit = () => {
    const num = parseFloat(importe.replace(',', '.'))
    if (!concepto.trim() || isNaN(num) || num <= 0) return
    store.addMovimiento({
      fecha,
      importe: tipo === 'gasto' ? -num : num,
      concepto: concepto.trim(),
      categoria,
      fuente: 'manual',
      hash: `${fecha}|${tipo === 'gasto' ? -num : num}|${concepto.trim()}`.slice(0, 64)
    })
    onClose()
  }

  return (
    <Sheet
      title="Nuevo movimiento"
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" onClick={onClose} style={{ flex: 1 }}>Cancelar</Button>
          <Button variant="primary" onClick={handleSubmit} style={{ flex: 2 }}>Guardar</Button>
        </div>
      }
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['gasto', 'ingreso'].map(t => (
          <button
            key={t}
            onClick={() => setTipo(t)}
            style={{
              flex: 1, padding: 12, borderRadius: 10,
              fontSize: 14, fontWeight: 600,
              textTransform: 'capitalize',
              background: tipo === t ? 'var(--accent-soft)' : 'var(--surface)',
              color: tipo === t ? 'var(--accent)' : 'var(--muted)',
              border: tipo === t ? '1px solid var(--accent)' : '1px solid var(--border)'
            }}
          >{t}</button>
        ))}
      </div>
      <Field label="Concepto">
        <input value={concepto} onChange={e => setConcepto(e.target.value)}
          placeholder="Ej. Mercadona, alquiler..." style={inputStyle} autoFocus />
      </Field>
      <Field label="Importe (€)">
        <input type="number" inputMode="decimal" value={importe}
          onChange={e => setImporte(e.target.value)}
          placeholder="0,00"
          style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }} />
      </Field>
      <Field label="Fecha">
        <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} style={inputStyle} />
      </Field>
      <Field label="Categoría">
        <select value={categoria} onChange={e => setCategoria(e.target.value)} style={inputStyle}>
          {categoriasFiltradas.map(c => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </Field>
    </Sheet>
  )
}

function EditMovimientoSheet({ store, mov, bulkIds, onClose }) {
  const isBulk = !!bulkIds
  const [categoria, setCategoria] = useState(mov?.categoria || 'sin-clasificar')
  const [tagsInput, setTagsInput] = useState((mov?.tags || []).join(', '))
  const [notas, setNotas] = useState(mov?.notas || '')

  const handleSave = () => {
    const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean)
    if (isBulk) {
      // En bulk solo cambiamos categoría
      store.updateMovimientos(bulkIds, { categoria })
    } else {
      store.updateMovimiento(mov.id, { categoria, tags, notas })
    }
    onClose()
  }

  const handleDelete = () => {
    if (isBulk) return
    if (confirm('¿Eliminar este movimiento?')) {
      store.deleteMovimiento(mov.id)
      onClose()
    }
  }

  return (
    <Sheet
      title={isBulk ? `Categorizar ${bulkIds.length}` : 'Editar movimiento'}
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', gap: 8 }}>
          {!isBulk && (
            <Button variant="ghost" onClick={handleDelete}
              style={{ color: 'var(--danger)' }}><Trash2 size={16} /></Button>
          )}
          <Button variant="secondary" onClick={onClose} style={{ flex: 1 }}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave} style={{ flex: 2 }}>Guardar</Button>
        </div>
      }
    >
      {!isBulk && mov && (
        <div style={{
          padding: 16,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          marginBottom: 16
        }}>
          <div style={{
            fontSize: 14, fontWeight: 500, marginBottom: 4
          }}>{mov.concepto}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            {formatDayMonth(mov.fecha)} ·
            <span className="mono" style={{
              marginLeft: 6, fontWeight: 600,
              color: mov.importe > 0 ? 'var(--success)' : 'var(--text)'
            }}>{formatMoney(mov.importe, { withSign: true })}</span>
          </div>
        </div>
      )}

      <Field label="Categoría">
        <select value={categoria} onChange={e => setCategoria(e.target.value)} style={inputStyle}>
          {store.state.categorias.map(c => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </Field>

      {!isBulk && (
        <>
          <Field label="Tags (separados por comas)" hint="Ej: vacaciones, trabajo, regalo">
            <input value={tagsInput} onChange={e => setTagsInput(e.target.value)}
              placeholder="vacaciones, regalo" style={inputStyle} />
          </Field>
          <Field label="Notas">
            <textarea value={notas} onChange={e => setNotas(e.target.value)}
              rows={2} style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }} />
          </Field>
        </>
      )}
    </Sheet>
  )
}

const fabStyle = {
  position: 'absolute',
  bottom: 'calc(80px + var(--safe-bottom))',
  right: 20,
  width: 56, height: 56, borderRadius: 28,
  background: 'linear-gradient(135deg, var(--accent-strong), var(--accent))',
  color: 'var(--bg)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  boxShadow: '0 8px 24px var(--accent-glow), 0 0 0 1px var(--accent-strong)',
  transition: 'transform 0.15s ease'
}
