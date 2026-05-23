import { TrendingUp, Sparkles } from 'lucide-react'

export function ForecastPlaceholder() {
  return (
    <div className="scroll-area" style={{ flex: 1, padding: '24px 20px' }}>
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: 28,
        fontWeight: 700,
        marginBottom: 6,
        letterSpacing: '-0.02em'
      }}>
        Previsión
      </h1>
      <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>
        Proyecta tu situación financiera a 6-12 meses con escenarios
      </p>

      <div style={{
        padding: 28,
        background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-elevated) 100%)',
        border: '1px solid var(--border)',
        borderRadius: 20,
        textAlign: 'center'
      }}>
        <div style={{
          width: 56,
          height: 56,
          margin: '0 auto 16px',
          borderRadius: 16,
          background: 'var(--accent-soft)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 32px var(--accent-glow)'
        }}>
          <TrendingUp size={26} color="var(--accent)" />
        </div>
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 18,
          fontWeight: 600,
          marginBottom: 8
        }}>
          Próximamente
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.5 }}>
          Proyecciones multi-mes con escenarios optimista/pesimista, detección automática de gastos recurrentes, y simulación interactiva "¿qué pasa si…?"
        </p>
      </div>

      <div style={{ marginTop: 24 }}>
        <h3 style={{
          fontSize: 13,
          color: 'var(--muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          fontWeight: 600,
          marginBottom: 12
        }}>
          Qué incluirá
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <FeatureRow text="Gráfico de patrimonio neto a 12 meses" />
          <FeatureRow text="Bandas de confianza optimista/pesimista" />
          <FeatureRow text="Detección de recurrentes desde tu histórico" />
          <FeatureRow text="Sliders para simular cambios de ingreso/gasto" />
          <FeatureRow text="Métricas de velocidad y runway" />
        </div>
      </div>
    </div>
  )
}

function FeatureRow({ text }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '12px 14px',
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      fontSize: 13
    }}>
      <Sparkles size={14} color="var(--accent)" />
      <span>{text}</span>
    </div>
  )
}
