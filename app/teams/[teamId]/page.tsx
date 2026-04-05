'use client'

import { useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Play, BarChart2, Calendar, Plus, X, Pencil, Trash2 } from 'lucide-react'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'
import type { Player } from '@/lib/types'

const PLAYER_COLORS = [
  '#2a7b88',
  '#2563eb',
  '#16a34a',
  '#ea580c',
  '#dc2626',
  '#9333ea',
  '#ca8a04',
  '#64748b',
]

function getContrastTextColor(bgHex: string): 'white' | 'black' {
  const r = parseInt(bgHex.slice(1, 3), 16)
  const g = parseInt(bgHex.slice(3, 5), 16)
  const b = parseInt(bgHex.slice(5, 7), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.5 ? 'black' : 'white'
}

export default function RosterPage() {
  const { teamId } = useParams<{ teamId: string }>()
  const router = useRouter()
  const { team, loading: teamLoading } = useTeam(teamId)
  const {
    players, loading: playersLoading, deletePlayer,
    assignToTrio, removeFromTrio, updatePlayerColor, updatePlayerRole, applyColorToTrio, toggleSubstitute,
  } = usePlayers(teamId)

  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [emptyTrios, setEmptyTrios] = useState<number[]>([])
  const [subsOpen, setSubsOpen] = useState(true)

  const { trioMap, unassigned, trioNumbers, substitutes } = useMemo(() => {
    const trioMap = new Map<number, Player[]>()
    const unassigned: Player[] = []
    const substitutes: Player[] = []
    players.forEach(p => {
      if (p.trio_number != null) {
        // Tous les joueurs avec un trio (permanents ET remplaçants) apparaissent dans leur trio
        if (!trioMap.has(p.trio_number)) trioMap.set(p.trio_number, [])
        trioMap.get(p.trio_number)!.push(p)
      } else if (p.is_substitute) {
        // Remplaçants sans trio → section Remplaçants
        substitutes.push(p)
      } else {
        // Permanents sans trio → Non assignés
        unassigned.push(p)
      }
    })
    const trioNumbers = [...trioMap.keys()].sort((a, b) => a - b)
    return { trioMap, unassigned, trioNumbers, substitutes }
  }, [players])

  const allTrioNumbers = useMemo(
    () => [...new Set([...trioNumbers, ...emptyTrios])].sort((a, b) => a - b),
    [trioNumbers, emptyTrios]
  )

  function addTrio() {
    const allMax = allTrioNumbers.length > 0 ? Math.max(...allTrioNumbers) : 0
    setEmptyTrios(prev => [...prev, allMax + 1])
  }

  function removeEmptyTrio(num: number) {
    setEmptyTrios(prev => prev.filter(n => n !== num))
  }

  async function handleAssignTrio(player: Player, trioNum: number | null) {
    if (trioNum === null) {
      await removeFromTrio(player.id)
    } else {
      const trioPlayers = trioMap.get(trioNum) ?? []
      await assignToTrio(player.id, trioNum, trioPlayers.length)
      setEmptyTrios(prev => prev.filter(n => n !== trioNum))
    }
    setEditingPlayer(prev => prev ? { ...prev, trio_number: trioNum } : null)
  }

  async function handleColorChange(color: string) {
    if (!editingPlayer) return
    await updatePlayerColor(editingPlayer.id, color)
    setEditingPlayer(prev => prev ? { ...prev, color } : null)
  }

  async function handleRoleChange(role: 'A' | 'D' | 'G') {
    if (!editingPlayer) return
    await updatePlayerRole(editingPlayer.id, role)
    setEditingPlayer(prev => prev ? { ...prev, player_role: role } : null)
  }

  async function handleApplyColorToTrio() {
    if (!editingPlayer || editingPlayer.trio_number == null) return
    await applyColorToTrio(editingPlayer.trio_number, teamId, editingPlayer.color)
  }

  async function handleDelete(id: string) {
    await deletePlayer(id)
    setConfirmDeleteId(null)
    setEditingPlayer(null)
  }

  async function handleToggleSubstitute(isSubstitute: boolean) {
    if (!editingPlayer) return
    await toggleSubstitute(editingPlayer.id, isSubstitute)
    setEditingPlayer(prev => prev ? { ...prev, is_substitute: isSubstitute, trio_number: isSubstitute ? null : prev.trio_number } : null)
  }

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

  function renderPlayerRow(player: Player) {
    const bg = player.color || '#2a7b88'
    const textColor = getContrastTextColor(bg)
    const fg = textColor === 'white' ? '#fff' : '#111'
    const fgMuted = textColor === 'white' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.55)'
    const fgBadgeBg = textColor === 'white' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.1)'
    return (
      <div
        key={player.id}
        onClick={() => setEditingPlayer(player)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 12px',
          borderRadius: 10,
          marginBottom: 6,
          background: player.is_substitute ? `${bg}99` : bg,
          cursor: 'pointer',
          border: player.is_substitute ? `1.5px dashed ${fg === '#fff' ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.25)'}` : '1.5px solid transparent',
        }}
      >
        <div style={{ color: fgMuted, fontWeight: 900, fontSize: 17, fontStyle: 'italic', minWidth: 36, textAlign: 'right' }}>
          #{player.number}
        </div>
        <div style={{ flex: 1, fontWeight: 700, fontSize: 16, color: fg }}>
          {player.name}
        </div>
        {player.is_substitute && (
          <div style={{ background: fgBadgeBg, color: fgMuted, borderRadius: 6, padding: '3px 6px', fontSize: 10, fontWeight: 800, letterSpacing: '0.5px' }}>
            SUB
          </div>
        )}
        <div style={{ background: fgBadgeBg, color: fg, borderRadius: 6, padding: '3px 8px', fontSize: 12, fontWeight: 800, letterSpacing: '0.5px' }}>
          {player.player_role || 'A'}
        </div>
        <Link
          href={`/teams/${teamId}/players/${player.id}/edit`}
          onClick={e => e.stopPropagation()}
          style={{ background: fgBadgeBg, color: fg, borderRadius: 8, padding: '6px 8px', display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <Pencil size={14} strokeWidth={2.5} />
        </Link>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
      <AppHeader title={team.name} backHref="/" primaryColor={P} secondaryColor={S} accentColor={A} />

      <div style={{ padding: '16px 16px 100px' }}>
        {/* Boutons d'action */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          <button style={btnPrimary} onClick={() => router.push(`/teams/${teamId}/match`)}>
            <Play size={16} strokeWidth={2.5} />Match
          </button>
          <button style={btnSecondary} onClick={() => router.push(`/teams/${teamId}/stats`)}>
            <BarChart2 size={16} strokeWidth={2.5} />Stats
          </button>
          <button style={btnSecondary} onClick={() => router.push(`/teams/${teamId}/schedule`)}>
            <Calendar size={16} strokeWidth={2.5} />Horaire
          </button>
        </div>

        {/* Header */}
        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 16, opacity: 0.75 }}>
          Alignement{!playersLoading && ` · ${players.length} joueur${players.length !== 1 ? 's' : ''}`}
        </div>

        {playersLoading && (
          <div style={{ color: `${S}88`, padding: '24px 0', textAlign: 'center', fontStyle: 'italic', fontWeight: 700 }}>
            Chargement…
          </div>
        )}

        {/* Blocs de trios */}
        {!playersLoading && allTrioNumbers.map(trioNum => {
          const trioPlayers = trioMap.get(trioNum) ?? []
          const isEmpty = trioPlayers.length === 0
          return (
            <div key={trioNum} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: S, opacity: 0.8, display: 'flex', alignItems: 'center', gap: 8 }}>
                  Trio {trioNum}
                  {trioPlayers.length > 0 && trioPlayers.length < 3 && (
                    <span style={{ color: '#ca8a04', fontSize: 10, fontWeight: 700 }}>({trioPlayers.length}/3)</span>
                  )}
                  {trioPlayers.length > 3 && (
                    <span style={{ color: '#dc2626', fontSize: 10, fontWeight: 700 }}>({trioPlayers.length} joueurs)</span>
                  )}
                </div>
                {isEmpty && (
                  <button
                    onClick={() => removeEmptyTrio(trioNum)}
                    style={{ background: 'none', border: 'none', color: '#f8717166', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 4, borderRadius: 6 }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div style={{
                background: `${P}55`,
                borderRadius: 12,
                padding: isEmpty ? '14px' : '8px 8px 2px',
                border: isEmpty ? `1.5px dashed ${S}33` : `1px solid ${S}22`,
              }}>
                {isEmpty
                  ? <div style={{ textAlign: 'center', color: `${S}44`, fontSize: 13, fontStyle: 'italic', fontWeight: 700 }}>Trio vide</div>
                  : trioPlayers.map(p => renderPlayerRow(p))
                }
              </div>
            </div>
          )
        })}

        {/* Bouton ajouter un trio */}
        {!playersLoading && (
          <button
            onClick={addTrio}
            style={{
              background: 'none', border: `1.5px dashed ${S}33`, borderRadius: 12,
              padding: '10px 16px', color: `${S}66`, fontSize: 13, fontWeight: 800,
              cursor: 'pointer', width: '100%', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 6, letterSpacing: '0.8px', textTransform: 'uppercase',
              fontStyle: 'italic', fontFamily: 'var(--font-barlow-condensed)', marginBottom: 20,
            }}
          >
            <Plus size={14} strokeWidth={2.5} />Ajouter un trio
          </button>
        )}

        {/* Non assignés */}
        {!playersLoading && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A, opacity: 0.55, marginBottom: 6 }}>
              Non assignés{unassigned.length > 0 && ` · ${unassigned.length}`}
            </div>
            <div style={{
              background: `${P}33`,
              borderRadius: 12,
              padding: unassigned.length === 0 ? '14px' : '8px 8px 2px',
              border: `1px solid ${S}18`,
            }}>
              {unassigned.length === 0
                ? <div style={{ textAlign: 'center', color: `${S}33`, fontSize: 13, fontStyle: 'italic', fontWeight: 700 }}>Aucun joueur non assigné</div>
                : unassigned.map(p => renderPlayerRow(p))
              }
            </div>
          </div>
        )}

        {/* Remplaçants */}
        {!playersLoading && (
          <div style={{ marginBottom: 24 }}>
            <button
              onClick={() => setSubsOpen(o => !o)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A, opacity: 0.55, display: 'flex', alignItems: 'center', gap: 6 }}>
                Remplaçants{substitutes.length > 0 && ` · ${substitutes.length}`}
              </div>
              <div style={{ color: `${A}55`, fontSize: 13 }}>{subsOpen ? '▲' : '▼'}</div>
            </button>
            {subsOpen && (
              <div style={{
                background: `${P}33`,
                borderRadius: 12,
                padding: substitutes.length === 0 ? '14px' : '8px 8px 2px',
                border: `1.5px dashed ${S}28`,
              }}>
                {substitutes.length === 0
                  ? <div style={{ textAlign: 'center', color: `${S}33`, fontSize: 13, fontStyle: 'italic', fontWeight: 700 }}>Aucun remplaçant</div>
                  : substitutes.map(p => renderPlayerRow(p))
                }
              </div>
            )}
          </div>
        )}

        {/* Bouton ajouter joueur */}
        <Link href={`/teams/${teamId}/players/new`} style={{ textDecoration: 'none', display: 'block' }}>
          <button style={{
            background: `linear-gradient(135deg, ${S}, ${S}bb)`,
            color: '#fff', border: 'none', borderRadius: 12, padding: '14px 20px',
            fontSize: 15, fontWeight: 800, cursor: 'pointer', width: '100%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            letterSpacing: '0.8px', textTransform: 'uppercase', fontStyle: 'italic',
            boxShadow: `0 4px 20px ${S}33`, fontFamily: 'var(--font-barlow-condensed)',
          }}>
            <Plus size={18} strokeWidth={2.5} />Ajouter un joueur
          </button>
        </Link>
      </div>

      {/* Dialog d'édition joueur */}
      {editingPlayer && (
        <div
          onClick={() => { setEditingPlayer(null); setConfirmDeleteId(null) }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', zIndex: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#0e1c22',
              borderRadius: '20px 20px 0 0',
              padding: '20px 20px 40px',
              width: '100%',
              maxWidth: 480,
              border: `1px solid ${S}33`,
              borderBottom: 'none',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ fontWeight: 800, fontSize: 18, fontStyle: 'italic', color: '#e0f0f3' }}>
                #{editingPlayer.number} {editingPlayer.name}
              </div>
              <button onClick={() => { setEditingPlayer(null); setConfirmDeleteId(null) }} style={{ background: 'none', border: 'none', color: `${S}88`, cursor: 'pointer', padding: 4 }}>
                <X size={20} />
              </button>
            </div>

            {/* Color picker */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 10 }}>Couleur</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {PLAYER_COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => handleColorChange(color)}
                    style={{
                      width: 40, height: 40, borderRadius: 10, background: color, border: 'none', cursor: 'pointer',
                      outline: editingPlayer.color === color ? '3px solid #fff' : '3px solid transparent',
                      outlineOffset: 2,
                    }}
                  />
                ))}
              </div>
              {editingPlayer.trio_number != null && (
                <button
                  onClick={handleApplyColorToTrio}
                  style={{
                    marginTop: 10, background: 'none', border: `1px solid ${S}44`,
                    borderRadius: 8, padding: '6px 12px', color: `${S}cc`, fontSize: 12,
                    fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)',
                  }}
                >
                  Appliquer au Trio {editingPlayer.trio_number}
                </button>
              )}
            </div>

            {/* Toggle A/D/G */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 10 }}>Position</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['A', 'D', 'G'] as const).map(role => (
                  <button
                    key={role}
                    onClick={() => handleRoleChange(role)}
                    style={{
                      flex: 1, padding: '10px', borderRadius: 10, border: 'none',
                      background: editingPlayer.player_role === role ? `linear-gradient(135deg, ${S}, ${S}bb)` : `${P}88`,
                      color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer',
                      fontFamily: 'var(--font-barlow-condensed)', fontStyle: 'italic',
                      boxShadow: editingPlayer.player_role === role ? `0 2px 10px ${S}44` : 'none',
                    }}
                  >
                    {role === 'A' ? 'Attaquant' : role === 'D' ? 'Défenseur' : 'Gardien'}
                  </button>
                ))}
              </div>
            </div>

            {/* Sélecteur trio */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 10 }}>Trio</div>
              <select
                value={editingPlayer.trio_number ?? ''}
                onChange={e => {
                  const val = e.target.value
                  handleAssignTrio(editingPlayer, val === '' ? null : Number(val))
                }}
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: 10,
                  background: `${P}cc`, border: `1px solid ${S}44`,
                  color: '#e0f0f3', fontSize: 15, fontWeight: 700,
                  fontFamily: 'var(--font-barlow-condensed)', cursor: 'pointer',
                }}
              >
                <option value="">Non assigné</option>
                {allTrioNumbers.map(n => (
                  <option key={n} value={n}>Trio {n}</option>
                ))}
              </select>
            </div>

            {/* Statut permanent / remplaçant */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 10 }}>Statut</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => handleToggleSubstitute(false)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: 10, border: 'none',
                    background: !editingPlayer.is_substitute ? `linear-gradient(135deg, ${S}, ${S}bb)` : `${P}88`,
                    color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer',
                    fontFamily: 'var(--font-barlow-condensed)', fontStyle: 'italic',
                    boxShadow: !editingPlayer.is_substitute ? `0 2px 10px ${S}44` : 'none',
                  }}
                >
                  Permanent
                </button>
                <button
                  onClick={() => handleToggleSubstitute(true)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: 10, border: `1.5px dashed ${S}55`,
                    background: editingPlayer.is_substitute ? `linear-gradient(135deg, ${S}, ${S}bb)` : 'none',
                    color: editingPlayer.is_substitute ? '#fff' : `${S}99`, fontWeight: 800, fontSize: 14, cursor: 'pointer',
                    fontFamily: 'var(--font-barlow-condensed)', fontStyle: 'italic',
                    boxShadow: editingPlayer.is_substitute ? `0 2px 10px ${S}44` : 'none',
                  }}
                >
                  Remplaçant
                </button>
              </div>
            </div>

            {/* Suppression */}
            {confirmDeleteId === editingPlayer.id ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => handleDelete(editingPlayer.id)}
                  style={{ flex: 1, background: '#dc2626', color: '#fff', border: 'none', borderRadius: 10, padding: '12px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}
                >
                  Confirmer la suppression
                </button>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  style={{ background: `${P}88`, color: '#fff', border: 'none', borderRadius: 10, padding: '12px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteId(editingPlayer.id)}
                style={{
                  width: '100%', background: 'none', border: `1px solid #dc262644`,
                  color: '#f87171', borderRadius: 10, padding: '12px', fontSize: 13,
                  fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)',
                  textTransform: 'uppercase', letterSpacing: '0.8px',
                }}
              >
                Supprimer ce joueur
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
