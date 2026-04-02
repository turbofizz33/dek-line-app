'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import { useTeams } from '@/hooks/use-teams'

const DEFAULTS = { primary: '#132f38', secondary: '#2a7b88', accent: '#7ecfd6' }

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '1.5px',
  marginBottom: 8,
  display: 'block',
}

export default function NewTeamPage() {
  const router = useRouter()
  const { addTeam } = useTeams()

  const [name, setName] = useState('')
  const [primary, setPrimary] = useState(DEFAULTS.primary)
  const [secondary, setSecondary] = useState(DEFAULTS.secondary)
  const [accent, setAccent] = useState(DEFAULTS.accent)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!name.trim()) { setError('Le nom est requis'); return }
    setSaving(true)
    setError(null)
    try {
      const team = await addTeam({
        name: name.trim(),
        primary_color: primary,
        secondary_color: secondary,
        accent_color: accent,
        logo_url: null,
        calendar_url: null,
      })
      router.push(`/teams/${team.id}`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : (e as { message?: string })?.message
      setError(msg ?? 'Erreur inconnue')
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    background: `${primary}cc`,
    border: `1px solid ${secondary}55`,
    borderRadius: 12,
    padding: '14px 16px',
    color: '#e0f0f3',
    fontSize: 16,
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'var(--font-barlow-condensed)',
    fontWeight: 600,
    outline: 'none',
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `linear-gradient(170deg, ${primary} 0%, #070d10 100%)`,
        color: '#e0f0f3',
        fontFamily: 'var(--font-barlow-condensed)',
      }}
    >
      <AppHeader
        title="Nouvelle équipe"
        backHref="/"
        primaryColor={primary}
        secondaryColor={secondary}
        accentColor={accent}
      />

      <div style={{ padding: '24px 16px 100px' }}>
        {/* Nom */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ ...labelStyle, color: accent }}>Nom</label>
          <input
            style={inputStyle}
            placeholder="Ex: Les Dragons"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            autoFocus
          />
        </div>

        {/* Couleurs */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
          <div style={{ flex: 1 }}>
            <label style={{ ...labelStyle, color: accent }}>Primaire</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="color"
                value={primary}
                onChange={e => setPrimary(e.target.value)}
                style={{ width: 48, height: 44, border: 'none', borderRadius: 8, cursor: 'pointer', background: 'none', padding: 0 }}
              />
              <span style={{ fontSize: 13, opacity: 0.6, fontFamily: 'monospace', fontStyle: 'normal' }}>{primary}</span>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <label style={{ ...labelStyle, color: accent }}>Secondaire</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="color"
                value={secondary}
                onChange={e => setSecondary(e.target.value)}
                style={{ width: 48, height: 44, border: 'none', borderRadius: 8, cursor: 'pointer', background: 'none', padding: 0 }}
              />
              <span style={{ fontSize: 13, opacity: 0.6, fontFamily: 'monospace', fontStyle: 'normal' }}>{secondary}</span>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <label style={{ ...labelStyle, color: accent }}>Accent</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="color"
                value={accent}
                onChange={e => setAccent(e.target.value)}
                style={{ width: 48, height: 44, border: 'none', borderRadius: 8, cursor: 'pointer', background: 'none', padding: 0 }}
              />
              <span style={{ fontSize: 13, opacity: 0.6, fontFamily: 'monospace', fontStyle: 'normal' }}>{accent}</span>
            </div>
          </div>
        </div>

        {/* Aperçu */}
        <div
          style={{
            background: `linear-gradient(135deg, ${secondary}18, ${primary}cc)`,
            borderRadius: 14,
            padding: 16,
            marginBottom: 24,
            border: `1px solid ${secondary}30`,
            borderLeft: `4px solid ${accent}`,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${secondary}, ${primary})`,
              border: `2px solid ${accent}44`,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
              fontWeight: 900,
              fontStyle: 'italic',
              color: accent,
            }}
          >
            {name.charAt(0).toUpperCase() || '?'}
          </div>
          <div style={{ flex: 1, fontSize: 22, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px', fontStyle: 'italic' }}>
            {name || 'Nom de l\'équipe'}
          </div>
        </div>

        {error && (
          <div style={{ color: '#f87171', fontSize: 14, fontWeight: 700, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={saving}
          style={{
            background: saving ? `${secondary}66` : `linear-gradient(135deg, ${secondary}, ${secondary}bb)`,
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '14px 20px',
            fontSize: 15,
            fontWeight: 800,
            cursor: saving ? 'not-allowed' : 'pointer',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
            fontStyle: 'italic',
            boxShadow: saving ? 'none' : `0 4px 20px ${secondary}33`,
            fontFamily: 'var(--font-barlow-condensed)',
          }}
        >
          {saving ? 'Création…' : 'Créer l\'équipe'}
        </button>
      </div>
    </div>
  )
}
