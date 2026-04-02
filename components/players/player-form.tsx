'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import type { Player, Team } from '@/lib/types'

interface PlayerFormProps {
  team: Team
  initialValues?: { name: string; number: string }
  onSubmit: (values: Omit<Player, 'id' | 'created_at'>) => Promise<void>
  mode: 'add' | 'edit'
}

export function PlayerForm({ team, initialValues, onSubmit, mode }: PlayerFormProps) {
  const router = useRouter()
  const P = team.primary_color
  const S = team.secondary_color
  const A = team.accent_color

  const [name, setName] = useState(initialValues?.name ?? '')
  const [number, setNumber] = useState(initialValues?.number ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!name.trim()) { setError('Le nom est requis'); return }
    const num = parseInt(number, 10)
    if (!number || isNaN(num) || num < 0 || num > 99) { setError('Numéro invalide (0–99)'); return }
    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        team_id: team.id,
        name: name.trim(),
        number: num,
      })
    } catch (e) {
      const msg = e instanceof Error ? e.message : (e as { message?: string })?.message
      setError(msg ?? 'Erreur inconnue')
      setSaving(false)
    }
  }

  const labelStyle: React.CSSProperties = {
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    color: A,
    marginBottom: 8,
    display: 'block',
  }

  const inputStyle: React.CSSProperties = {
    background: `${P}cc`,
    border: `1px solid ${S}55`,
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
        background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`,
        color: '#e0f0f3',
        fontFamily: 'var(--font-barlow-condensed)',
      }}
    >
      <AppHeader
        title={mode === 'add' ? 'Ajouter un joueur' : 'Modifier le joueur'}
        backHref={`/teams/${team.id}`}
        primaryColor={P}
        secondaryColor={S}
        accentColor={A}
      />

      <div style={{ padding: '24px 16px 100px' }}>
        {/* Nom */}
        <div style={{ marginBottom: 20 }}>
          <label style={labelStyle}>Nom</label>
          <input
            style={inputStyle}
            placeholder="Prénom Nom"
            value={name}
            onChange={e => setName(e.target.value)}
            autoFocus
          />
        </div>

        {/* Numéro */}
        <div style={{ marginBottom: 28 }}>
          <label style={labelStyle}>Numéro</label>
          <input
            style={inputStyle}
            type="number"
            inputMode="numeric"
            placeholder="Ex: 10"
            min={0}
            max={99}
            value={number}
            onChange={e => setNumber(e.target.value)}
          />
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
            background: saving ? `${S}66` : `linear-gradient(135deg, ${S}, ${S}bb)`,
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
            boxShadow: saving ? 'none' : `0 4px 20px ${S}33`,
            fontFamily: 'var(--font-barlow-condensed)',
          }}
        >
          {saving ? 'Sauvegarde…' : mode === 'add' ? 'Ajouter' : 'Sauvegarder'}
        </button>

        {mode === 'edit' && (
          <button
            onClick={() => router.back()}
            style={{
              background: 'none',
              border: `1px solid ${S}44`,
              borderRadius: 12,
              padding: '12px 20px',
              marginTop: 10,
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
              width: '100%',
              color: `${A}88`,
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              fontFamily: 'var(--font-barlow-condensed)',
            }}
          >
            Annuler
          </button>
        )}
      </div>
    </div>
  )
}
