import { Upload, Sparkles } from 'lucide-react'

export function Onboarding({ onStart }) {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      padding: '0 24px',
      paddingTop: 'calc(var(--safe-top) + 60px)',
      paddingBottom: 'calc(var(--safe-bottom) + 24px)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute',
        top: '20%', left: '50%',
        transform: 'translateX(-50%)',
        width: 320, height: 320,
        background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
        pointerEvents: 'none',
        opacity: 0.5
      }} />

      <div style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center'
      }}>
        <img
          src="/icon-192.png"
          alt="Finni"
          style={{
            width: 96, height: 96,
            borderRadius: 24,
            marginBottom: 32,
            boxShadow: '0 12px 48px var(--accent-glow), 0 0 0 1px var(--border)'
          }}
        />

        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 36,
          fontWeight: 700,
          letterSpacing: '-0.03em',
          marginBottom: 12,
          background: 'linear-gradient(135deg, var(--text) 0%, var(--accent) 120%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          Bienvenido a Finni
        </h1>

        <p style={{
          fontSize: 15,
          color: 'var(--muted)',
          lineHeight: 1.5,
          maxWidth: 320,
          marginBottom: 40
        }}>
          Sube tu primer extracto bancario en Excel y Finni construirá tu dashboard automáticamente.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', maxWidth: 320, marginBottom: 32 }}>
          <Feature icon="⚡" text="Categorías detectadas del banco" />
          <Feature icon="🔒" text="Tus datos nunca salen del móvil" />
          <Feature icon="📊" text="Previsiones a 6-12 meses" />
        </div>
      </div>

      <button
        onClick={onStart}
        style={{
          width: '100%',
          padding: '16px 20px',
          borderRadius: 14,
          fontWeight: 600,
          fontSize: 16,
          color: 'var(--bg)',
          background: 'linear-gradient(135deg, var(--accent-strong), var(--accent))',
          boxShadow: '0 8px 28px var(--accent-glow)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          position: 'relative',
          zIndex: 1
        }}
      >
        <Upload size={18} />
        Subir mi primer Excel
      </button>
    </div>
  )
}

function Feature({ icon, text }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 16px',
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      fontSize: 14,
      textAlign: 'left'
    }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <span style={{ color: 'var(--text)' }}>{text}</span>
    </div>
  )
}
