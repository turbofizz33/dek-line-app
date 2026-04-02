'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Play, BarChart2, Calendar, Plus, Pencil, Trash2 } from 'lucide-react'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'

export default function RosterPage() {
  const { teamId } = useParams<{ teamId: string }>()
  const router = useRouter()
  const { team, loading: teamLoading } = useTeam(teamId)
  const { players, loading: playersLoading, deletePlayer } = usePlayers(teamId)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  if (teamLoading) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        Chargement…
      </div>
    )
  }

  if (!team) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f87171', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        Équipe introuvable.
      </div>
    )
  }

  const P = team.primary_color
  const S = team.secondary_color
  const A = team.accent_color

  async function handleDelete(id: string) {
    await deletePlayer(id)
    setConfirmDelete(null)
  }

  const btnPrimary: React.CSSProperties = {
    background: `linear-gradient(135deg, ${S}, ${S}bb)`,
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    padding: '12px 10px',
    fontSize: 13,
    fontWeight: 800,
    cursor: 'pointer',
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    fontStyle: 'italic',
    boxShadow: `0 3px 12px ${S}33`,
    fontFamily: 'var(--font-barlow-condensed)',
  }

  const btnSecondary: React.CSSProperties = {
    ...btnPrimary,
    background: `${P}cc`,
    border: `1px solid ${S}55`,
    boxShadow: 'none',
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
        title={team.name}
        backHref="/"
        primaryColor={P}
        secondaryColor={S}
        accentColor={A}
      />

      <div style={{ padding: '16px 16px 100px' }}>
        {/* Boutons d'action */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button style={btnPrimary} onClick={() => router.push(`/teams/${teamId}/match`)}>
            <Play size={16} strokeWidth={2.5} />
            Match
          </button>
          <button style={btnSecondary} onClick={() => router.push(`/teams/${teamId}/stats`)}>
            <BarChart2 size={16} strokeWidth={2.5} />
            Stats
          </button>
          <button style={btnSecondary} onClick={() => router.push(`/teams/${teamId}/schedule`)}>
            <Calendar size={16} strokeWidth={2.5} />
            Horaire
          </button>
        </div>

        {/* Liste des joueurs */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 12, opacity: 0.75 }}>
            Alignement{!playersLoading && ` · ${players.length} joueur${players.length !== 1 ? 's' : ''}`}
          </div>

          {playersLoading && (
            <div style={{ color: `${S}88`, padding: '24px 0', textAlign: 'center', fontStyle: 'italic', fontWeight: 700 }}>
              Chargement…
            </div>
          )}

          {!playersLoading && players.length === 0 && (
            <div style={{ color: `${S}66`, padding: '24px 0', textAlign: 'center', fontStyle: 'italic', fontWeight: 700 }}>
              Aucun joueur. Ajoute-en un!
            </div>
          )}

          {players.map(player => (
            <div
              key={player.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 0',
                borderBottom: `1px solid ${S}12`,
                animation: 'slideUp 0.3s ease',
              }}
            >
              {/* Numéro */}
              <div
                style={{
                  background: `linear-gradient(135deg, ${S}, ${S}aa)`,
                  color: '#fff',
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 900,
                  fontSize: 17,
                  flexShrink: 0,
                  fontStyle: 'italic',
                  boxShadow: `0 2px 8px ${S}44`,
                }}
              >
                {player.number}
              </div>

              {/* Nom */}
              <div style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>
                {player.name}
              </div>

              {/* Bouton Modifier */}
              <Link
                href={`/teams/${teamId}/players/${player.id}/edit`}
                style={{
                  background: `${S}33`,
                  color: A,
                  borderRadius: 8,
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                }}
              >
                <Pencil size={16} strokeWidth={2.5} />
              </Link>

              {/* Bouton Supprimer */}
              {confirmDelete === player.id ? (
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    onClick={() => handleDelete(player.id)}
                    style={{
                      background: '#dc2626',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      padding: '8px 14px',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-barlow-condensed)',
                    }}
                  >
                    Oui
                  </button>
                  <button
                    onClick={() => setConfirmDelete(null)}
                    style={{
                      background: `${S}33`,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 10,
                      padding: '8px 14px',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-barlow-condensed)',
                    }}
                  >
                    Non
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(player.id)}
                  style={{
                    background: `${S}33`,
                    border: 'none',
                    color: '#f87171',
                    borderRadius: 8,
                    padding: '8px 10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <Trash2 size={16} strokeWidth={2.5} />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Bouton ajouter joueur */}
        <Link href={`/teams/${teamId}/players/new`} style={{ textDecoration: 'none', display: 'block' }}>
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
            Ajouter un joueur
          </button>
        </Link>
      </div>
    </div>
  )
}
