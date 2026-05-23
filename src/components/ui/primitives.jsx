import { useEffect } from 'react'
import { X } from 'lucide-react'
import * as Lucide from 'lucide-react'

// ============ SHEET MODAL ============
export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-end',
        zIndex: 50,
        animation: 'fadeIn 0.2s ease'
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="slide-up"
        style={{
          width: '100%',
          maxHeight: '90dvh',
          background: 'var(--surface-elevated)',
          borderRadius: '24px 24px 0 0',
          border: '1px solid var(--border)',
          borderBottom: 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div style={{
          padding: '12px 20px 0',
          flexShrink: 0
        }}>
          <div style={{
            width: 36, height: 4,
            background: 'var(--border)',
            borderRadius: 2,
            margin: '0 auto 16px'
          }} />
          {title && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 16
            }}>
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: 20, fontWeight: 600,
                letterSpacing: '-0.02em'
              }}>{title}</h2>
              <button
                onClick={onClose}
                style={{
                  width: 32, height: 32, borderRadius: 10,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--muted)',
                  background: 'var(--surface)'
                }}
              ><X size={16} /></button>
            </div>
          )}
        </div>
        <div
          className="scroll-area"
          style={{
            flex: 1,
            padding: '0 20px 16px',
            overflowY: 'auto'
          }}
        >
          {children}
        </div>
        {footer && (
          <div style={{
            padding: '16px 20px calc(20px + var(--safe-bottom))',
            borderTop: '1px solid var(--border)',
            background: 'var(--surface-elevated)',
            flexShrink: 0
          }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ============ BUTTON ============
export function Button({ variant = 'primary', size = 'md', children, icon: Icon, ...props }) {
  const variants = {
    primary: {
      color: 'var(--bg)',
      background: 'linear-gradient(135deg, var(--accent-strong), var(--accent))',
      boxShadow: '0 4px 16px var(--accent-glow)',
      border: 'none'
    },
    secondary: {
      color: 'var(--text)',
      background: 'var(--surface)',
      border: '1px solid var(--border)'
    },
    ghost: {
      color: 'var(--muted)',
      background: 'transparent',
      border: 'none'
    },
    danger: {
      color: 'var(--danger)',
      background: 'var(--danger-soft)',
      border: '1px solid var(--danger)'
    },
    accent: {
      color: 'var(--accent)',
      background: 'var(--accent-soft)',
      border: '1px solid var(--accent)'
    }
  }
  const sizes = {
    sm: { padding: '8px 12px', fontSize: 13, borderRadius: 8 },
    md: { padding: '12px 16px', fontSize: 14, borderRadius: 12 },
    lg: { padding: '14px 20px', fontSize: 15, borderRadius: 14 }
  }
  return (
    <button
      {...props}
      style={{
        ...variants[variant],
        ...sizes[size],
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: 'all 0.15s ease',
        ...props.style
      }}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  )
}

// ============ COLOR PICKER ============
export const COLOR_OPTIONS = [
  '#4ade80', '#34d399', '#22d3ee', '#60a5fa', '#a78bfa',
  '#c084fc', '#b794ff', '#f472b6', '#fb7185', '#ff5478',
  '#fb923c', '#fbbf24', '#facc15', '#84cc16', '#06b6d4',
  '#94a3b8', '#7a7a92'
]

export function ColorPicker({ value, onChange }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(6, 1fr)',
      gap: 10
    }}>
      {COLOR_OPTIONS.map(color => {
        const selected = color === value
        return (
          <button
            key={color}
            onClick={() => onChange(color)}
            style={{
              aspectRatio: '1',
              borderRadius: 12,
              background: color,
              border: selected ? '2px solid var(--text)' : '2px solid transparent',
              boxShadow: selected ? `0 0 16px ${color}88` : `0 0 8px ${color}33`,
              transition: 'all 0.15s ease',
              cursor: 'pointer'
            }}
            aria-label={`Color ${color}`}
          />
        )
      })}
    </div>
  )
}

// ============ ICON PICKER ============
export const ICON_OPTIONS = [
  'shopping-cart', 'home', 'car', 'music', 'heart-pulse',
  'repeat', 'utensils', 'briefcase', 'circle-help', 'plane',
  'gift', 'graduation-cap', 'wrench', 'shirt', 'gamepad-2',
  'coffee', 'book', 'fuel', 'phone', 'wifi',
  'tv', 'pill', 'dumbbell', 'bus', 'train',
  'banknote', 'credit-card', 'piggy-bank', 'trending-up', 'wallet',
  'sparkles', 'baby', 'paw-print', 'wine', 'pizza',
  'package', 'building', 'landmark', 'palette', 'tag'
]

export function IconPicker({ value, onChange }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(5, 1fr)',
      gap: 8
    }}>
      {ICON_OPTIONS.map(name => {
        const PascalName = name.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('')
        const Icon = Lucide[PascalName]
        if (!Icon) return null
        const selected = name === value
        return (
          <button
            key={name}
            onClick={() => onChange(name)}
            style={{
              aspectRatio: '1',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: selected ? 'var(--accent-soft)' : 'var(--surface)',
              border: selected ? '1px solid var(--accent)' : '1px solid var(--border)',
              color: selected ? 'var(--accent)' : 'var(--muted)',
              transition: 'all 0.15s ease',
              cursor: 'pointer'
            }}
            aria-label={name}
          >
            <Icon size={18} />
          </button>
        )
      })}
    </div>
  )
}

export function CategoryIcon({ name, color, size = 16 }) {
  if (!name) return null
  const PascalName = name.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('')
  const Icon = Lucide[PascalName]
  if (!Icon) return null
  return <Icon size={size} color={color || 'currentColor'} />
}

// ============ INPUT FIELD ============
export function Field({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{
        fontSize: 12, color: 'var(--muted)',
        marginBottom: 6,
        textTransform: 'uppercase', letterSpacing: '0.05em',
        fontWeight: 600
      }}>{label}</div>
      {children}
      {hint && (
        <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 4 }}>{hint}</div>
      )}
    </div>
  )
}

export const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  color: 'var(--text)',
  outline: 'none',
  fontSize: 16,
  fontFamily: 'var(--font-body)'
}
