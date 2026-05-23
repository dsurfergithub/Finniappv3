// Donut chart SVG para distribución de categorías
import { formatMoney } from '../../lib/format'

export function DonutChart({ data, total, onSelectCategory }) {
  // data: [{ cat, total }]
  const filtered = data.filter(d => d.total > 0)
  if (filtered.length === 0 || total === 0) return null

  const size = 200
  const stroke = 28
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const cx = size / 2
  const cy = size / 2

  let offset = 0
  const segments = filtered.map(({ cat, total: t }) => {
    const portion = t / total
    const length = portion * circumference
    const seg = {
      cat, total: t, portion,
      dashOffset: offset,
      dashLength: length
    }
    offset += length
    return seg
  })

  return (
    <div style={{
      padding: 20,
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 14,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 16
    }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={radius}
            stroke="var(--bg)" strokeWidth={stroke}
            fill="none"
          />
          {/* Segments */}
          {segments.map((seg, i) => (
            <circle
              key={seg.cat.id}
              cx={cx} cy={cy} r={radius}
              stroke={seg.cat.color}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${seg.dashLength} ${circumference}`}
              strokeDashoffset={-seg.dashOffset}
              style={{
                cursor: 'pointer',
                transition: 'stroke-width 0.15s ease',
                filter: `drop-shadow(0 0 6px ${seg.cat.color}88)`
              }}
              onClick={() => onSelectCategory?.(seg.cat)}
            />
          ))}
        </svg>
        {/* Centro: total */}
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none'
        }}>
          <div style={{
            fontSize: 11,
            color: 'var(--muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            fontWeight: 600,
            marginBottom: 4
          }}>Total</div>
          <div className="mono display" style={{
            fontSize: 22,
            fontWeight: 700
          }}>
            {formatMoney(total, { compact: true })}
          </div>
        </div>
      </div>

      {/* Leyenda compacta */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        justifyContent: 'center',
        width: '100%'
      }}>
        {segments.slice(0, 6).map(seg => (
          <button
            key={seg.cat.id}
            onClick={() => onSelectCategory?.(seg.cat)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '4px 8px',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 99,
              fontSize: 11,
              fontWeight: 500
            }}
          >
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: seg.cat.color,
              boxShadow: `0 0 6px ${seg.cat.color}88`
            }} />
            <span>{seg.cat.nombre}</span>
            <span style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
              {Math.round(seg.portion * 100)}%
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
