import { useState } from 'react'
import { Sheet, Button, ColorPicker, IconPicker, Field, inputStyle, CategoryIcon, COLOR_OPTIONS } from './primitives'
import { Trash2, GitMerge, AlertTriangle } from 'lucide-react'

export function CategoryEditor({ store, categoria, onClose }) {
  const isNew = !categoria
  const [nombre, setNombre] = useState(categoria?.nombre || '')
  const [color, setColor] = useState(categoria?.color || COLOR_OPTIONS[Math.floor(Math.random() * COLOR_OPTIONS.length)])
  const [icono, setIcono] = useState(categoria?.icono || null)
  const [tipo, setTipo] = useState(categoria?.tipo || 'gasto')
  const [mode, setMode] = useState('edit') // 'edit' | 'merge' | 'confirm-delete'

  const canSave = nombre.trim().length > 0
  const movsEnEsta = categoria
    ? store.state.movimientos.filter(m => m.categoria === categoria.id).length
    : 0

  const handleSave = () => {
    if (!canSave) return
    if (isNew) {
      store.addCategoria({
        id: slugify(nombre),
        nombre: nombre.trim(),
        color, icono, tipo
      })
    } else {
      store.updateCategoria(categoria.id, { nombre: nombre.trim(), color, icono, tipo })
    }
    onClose()
  }

  if (mode === 'merge') {
    return (
      <MergeView
        store={store}
        categoria={categoria}
        onCancel={() => setMode('edit')}
        onDone={onClose}
      />
    )
  }

  if (mode === 'confirm-delete') {
    return (
      <Sheet title="Eliminar categoría" onClose={onClose}
        footer={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="secondary" onClick={() => setMode('edit')} style={{ flex: 1 }}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => { store.deleteCategoria(categoria.id); onClose() }}
              style={{ flex: 2 }}
            >
              Sí, eliminar
            </Button>
          </div>
        }
      >
        <div style={{
          padding: 20,
          background: 'var(--danger-soft)',
          border: '1px solid var(--danger)',
          borderRadius: 12,
          marginBottom: 16
        }}>
          <AlertTriangle size={24} color="var(--danger)" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 14, lineHeight: 1.5 }}>
            <strong>"{categoria.nombre}"</strong> tiene <strong>{movsEnEsta}</strong> movimientos.
            <br /><br />
            Si la eliminas, esos movimientos pasarán a <strong>"Sin clasificar"</strong>.
          </div>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet
      title={isNew ? 'Nueva categoría' : 'Editar categoría'}
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" onClick={onClose} style={{ flex: 1 }}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave} disabled={!canSave} style={{ flex: 2, opacity: canSave ? 1 : 0.5 }}>
            {isNew ? 'Crear' : 'Guardar'}
          </Button>
        </div>
      }
    >
      {/* Preview */}
      <div style={{
        padding: 20,
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        marginBottom: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: `${color}22`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 0 16px ${color}44`
        }}>
          {icono ? <CategoryIcon name={icono} color={color} size={22} /> :
            <div style={{ width: 16, height: 16, borderRadius: '50%', background: color }} />
          }
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{nombre || 'Nombre de la categoría'}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', textTransform: 'capitalize' }}>{tipo}</div>
        </div>
      </div>

      <Field label="Nombre">
        <input
          value={nombre}
          onChange={e => setNombre(e.target.value)}
          placeholder="Ej. Comida, Restaurantes..."
          style={inputStyle}
          autoFocus={isNew}
        />
      </Field>

      <Field label="Tipo">
        <div style={{ display: 'flex', gap: 8 }}>
          {['gasto', 'ingreso', 'ambos'].map(t => (
            <button
              key={t}
              onClick={() => setTipo(t)}
              style={{
                flex: 1, padding: '10px',
                borderRadius: 10,
                fontSize: 13, fontWeight: 600,
                textTransform: 'capitalize',
                background: tipo === t ? 'var(--accent-soft)' : 'var(--surface)',
                color: tipo === t ? 'var(--accent)' : 'var(--muted)',
                border: tipo === t ? '1px solid var(--accent)' : '1px solid var(--border)',
                transition: 'all 0.15s ease'
              }}
            >{t}</button>
          ))}
        </div>
      </Field>

      <Field label="Color">
        <ColorPicker value={color} onChange={setColor} />
      </Field>

      <Field label="Icono (opcional)">
        {icono && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIcono(null)}
            style={{ marginBottom: 8 }}
          >
            Quitar icono
          </Button>
        )}
        <IconPicker value={icono} onChange={setIcono} />
      </Field>

      {!isNew && (
        <div style={{
          marginTop: 24,
          paddingTop: 16,
          borderTop: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', gap: 8
        }}>
          <div style={{
            fontSize: 12, color: 'var(--muted)',
            textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600,
            marginBottom: 4
          }}>
            Avanzado
          </div>
          <Button variant="secondary" icon={GitMerge} onClick={() => setMode('merge')}>
            Fusionar con otra categoría
          </Button>
          <Button variant="danger" icon={Trash2} onClick={() => setMode('confirm-delete')}>
            Eliminar categoría
          </Button>
        </div>
      )}
    </Sheet>
  )
}

function MergeView({ store, categoria, onCancel, onDone }) {
  const [target, setTarget] = useState(null)
  const otrasCategorias = store.state.categorias.filter(c => c.id !== categoria.id)
  const movsEnEsta = store.state.movimientos.filter(m => m.categoria === categoria.id).length

  const handleMerge = () => {
    if (!target) return
    store.fusionarCategorias(categoria.id, target.id)
    onDone()
  }

  return (
    <Sheet
      title={`Fusionar "${categoria.nombre}"`}
      onClose={onCancel}
      footer={
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" onClick={onCancel} style={{ flex: 1 }}>Cancelar</Button>
          <Button
            variant="primary"
            icon={GitMerge}
            onClick={handleMerge}
            disabled={!target}
            style={{ flex: 2, opacity: target ? 1 : 0.5 }}
          >
            Fusionar
          </Button>
        </div>
      }
    >
      <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.5 }}>
        Los <strong style={{ color: 'var(--text)' }}>{movsEnEsta} movimientos</strong> pasarán a la categoría
        que elijas, y <strong style={{ color: 'var(--text)' }}>"{categoria.nombre}"</strong> se eliminará.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {otrasCategorias.map(cat => (
          <button
            key={cat.id}
            onClick={() => setTarget(cat)}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 14px',
              background: target?.id === cat.id ? 'var(--accent-soft)' : 'var(--surface)',
              border: target?.id === cat.id ? '1px solid var(--accent)' : '1px solid var(--border)',
              borderRadius: 12,
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{
              width: 32, height: 32, borderRadius: 10,
              background: `${cat.color}22`,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {cat.icono ? <CategoryIcon name={cat.icono} color={cat.color} size={16} /> :
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: cat.color }} />
              }
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{cat.nombre}</div>
            </div>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

function slugify(s) {
  return String(s).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'cat-' + Date.now()
}
