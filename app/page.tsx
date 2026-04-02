'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'
import { useTeams } from '@/hooks/use-teams'

const P = '#132f38'   // primary
const S = '#2a7b88'   // secondary
const A = '#7ecfd6'   // accent

function GoalIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10M12 2a15 15 0 0 0-4 10 15 15 0 0 0 4 10M2 12h20" />
    </svg>
  )
}

export default function TeamsPage() {
  const { teams, loading } = useTeams()

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`,
        color: '#e0f0f3',
        fontFamily: 'var(--font-barlow-condensed)',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: P,
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          borderBottom: `2px solid ${S}88`,
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <span style={{ color: A, display: 'flex' }}><GoalIcon /></span>
        <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: '1.5px', textTransform: 'uppercase', fontStyle: 'italic', flex: 1 }}>
          DekLineApp
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: '16px 16px 100px' }}>
        {/* Section title */}
        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 12, opacity: 0.75 }}>
          Mes équipes
        </div>

        {loading && (
          <div style={{ color: `${S}88`, padding: '40px 0', textAlign: 'center', fontWeight: 700, fontStyle: 'italic' }}>
            Chargement…
          </div>
        )}

        {!loading && teams.length === 0 && (
          <div style={{ color: `${S}88`, padding: '40px 0', textAlign: 'center', fontWeight: 700, fontStyle: 'italic' }}>
            Aucune équipe. Crée-en une!
          </div>
        )}

        {teams.map(team => (
          <Link key={team.id} href={`/teams/${team.id}`} style={{ textDecoration: 'none' }}>
            <div
              style={{
                background: `linear-gradient(135deg, ${team.secondary_color}18, ${team.primary_color}cc)`,
                borderRadius: 14,
                padding: 16,
                marginBottom: 10,
                border: `1px solid ${team.secondary_color}30`,
                borderLeft: `4px solid ${team.accent_color}`,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                animation: 'slideUp 0.3s ease',
              }}
            >
              {/* Logo / initiale */}
              {team.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={team.logo_url}
                  alt={team.name}
                  style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                />
              ) : (
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${team.secondary_color}, ${team.primary_color})`,
                    border: `2px solid ${team.accent_color}44`,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    fontWeight: 900,
                    fontStyle: 'italic',
                    color: team.accent_color,
                  }}
                >
                  {team.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 22, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px', fontStyle: 'italic', color: '#e0f0f3' }}>
                  {team.name}
                </div>
              </div>

              <div style={{ color: team.accent_color, opacity: 0.5, fontSize: 24, lineHeight: 1 }}>›</div>
            </div>
          </Link>
        ))}

        {/* Bouton ajouter */}
        <div style={{ marginTop: 8 }}>
          <Link href="/teams/new" style={{ textDecoration: 'none', display: 'block' }}>
            <button
              style={{
                background: `linear-gradient(135deg, ${S}, ${S}bb)`,
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                padding: '14px 20px',
                fontSize: 15,
                fontWeight: 800,
                cursor: 'pointer',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                fontStyle: 'italic',
                boxShadow: `0 4px 20px ${S}33`,
                fontFamily: 'var(--font-barlow-condensed)',
              }}
            >
              <Plus size={18} strokeWidth={2.5} />
              Ajouter une équipe
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
