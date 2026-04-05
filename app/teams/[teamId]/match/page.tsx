'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { RotateCcw } from 'lucide-react'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'
import { useMatch } from '@/hooks/use-match'
import type { PlayerStats } from '@/hooks/use-match'
import { createClient } from '@/lib/supabase/client'
import type { Player } from '@/lib/types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getContrastTextColor(bgHex: string): 'white' | 'black' {
  const r = parseInt(bgHex.slice(1, 3), 16)
  const g = parseInt(bgHex.slice(3, 5), 16)
  const b = parseInt(bgHex.slice(5, 7), 16)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5 ? 'black' : 'white'
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlayerConfig { included: boolean; role: 'A' | 'D' | 'G' }
interface ActivePlayer { player: Player; status: 'on_ice' | 'bench'; player_role: 'A' | 'D' | 'G' }

// ─── Player row ───────────────────────────────────────────────────────────────

function PlayerRow({ entry, onGoal, onAssist, onToBench, onToIce }: {
  entry: ActivePlayer; onGoal: () => void; onAssist: () => void; onToBench?: () => void; onToIce?: () => void
}) {
  const bg = entry.player.color || '#2a7b88'
  const textColor = getContrastTextColor(bg)
  const fg = textColor === 'white' ? '#fff' : '#111'
  const fgMuted = textColor === 'white' ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.5)'
  const fgBadge = textColor === 'white' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.1)'
  const stats = entry as ActivePlayer & { _stats?: PlayerStats }
  void stats

  return (
    <div style={{
      display: 'flex', alignItems: 'stretch', borderRadius: 10, marginBottom: 6, overflow: 'hidden',
      background: entry.player.is_substitute ? `${bg}99` : bg,
      border: entry.player.is_substitute
        ? `1.5px dashed ${fg === '#fff' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.2)'}`
        : '1.5px solid transparent',
    }}>
      {/* Info joueur */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 10px', minHeight: 48 }}>
        <div style={{ color: fgMuted, fontWeight: 900, fontSize: 16, fontStyle: 'italic', minWidth: 30, textAlign: 'right' }}>
          #{entry.player.number}
        </div>
        <div style={{ flex: 1, fontWeight: 700, fontSize: 15, color: fg, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
          {entry.player.name}
          {entry.player.is_substitute && <span style={{ marginLeft: 6, fontSize: 10, color: fgMuted, fontWeight: 800 }}>SUB</span>}
        </div>
        <div style={{ background: fgBadge, color: fg, borderRadius: 6, padding: '3px 7px', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
          {entry.player_role}
        </div>
      </div>
      <button onClick={onGoal} style={{ width: 46, background: '#4ade8018', border: 'none', borderLeft: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🥅</button>
      <button onClick={onAssist} style={{ width: 46, background: '#38bdf818', border: 'none', borderLeft: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>🏒</button>
      {onToBench && (
        <button onClick={onToBench} style={{ width: 42, background: 'rgba(0,0,0,0.2)', border: 'none', borderLeft: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: fg }}>↓</button>
      )}
      {onToIce && (
        <button onClick={onToIce} style={{ width: 42, background: 'rgba(74,222,128,0.15)', border: 'none', borderLeft: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#4ade80' }}>↑</button>
      )}
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function MatchPage() {
  const { teamId } = useParams<{ teamId: string }>()
  const { team } = useTeam(teamId)
  const { players } = usePlayers(teamId)
  const {
    match, matchStats, onIce, score, loading,
    startMatch, setOnIce,
    recordGoalFor, recordAssist, recordGoalAgainst,
    recordPenalty, undoLast, endMatch, events,
  } = useMatch(teamId)

  const [lineupConfig, setLineupConfig] = useState<Record<string, PlayerConfig>>({})
  const [lineupInitialized, setLineupInitialized] = useState(false)
  const [activeLineup, setActiveLineup] = useState<ActivePlayer[]>([])
  const [lineupLoaded, setLineupLoaded] = useState(false)

  // Source de vérité unique : met à jour activeLineup ET onIce ensemble
  function applyLineup(lineup: ActivePlayer[]) {
    setActiveLineup(lineup)
    setOnIce(lineup.filter(e => e.status === 'on_ice').map(e => e.player.id))
  }

  const [opponent, setOpponent] = useState('')
  const [starting, setStarting] = useState(false)
  const [penaltyStep, setPenaltyStep] = useState<'closed' | 'choose' | string>('closed')
  const [penaltyMinutes, setPenaltyMinutes] = useState(2)
  const [showLog, setShowLog] = useState(false)

  const P = team?.primary_color ?? '#132f38'
  const S = team?.secondary_color ?? '#2a7b88'
  const A = team?.accent_color ?? '#7ecfd6'

  // Reset du lineup quand le match change (navigation away/back ou nouveau match)
  useEffect(() => {
    setLineupLoaded(false)
    setActiveLineup([])
    setOnIce([])
  }, [match?.id, setOnIce])

  // Init pre-match lineup depuis les joueurs
  useEffect(() => {
    if (players.length > 0 && !lineupInitialized) {
      const config: Record<string, PlayerConfig> = {}
      players.forEach(p => {
        config[p.id] = { included: !p.is_substitute, role: p.player_role || 'A' }
      })
      setLineupConfig(config)
      setLineupInitialized(true)
    }
  }, [players, lineupInitialized])

  // Charger le lineup pour le match actif
  useEffect(() => {
    if (match?.status === 'live' && match.id && !lineupLoaded) {
      const supabase = createClient()
      supabase
        .from('match_lineup')
        .select('*, player:players(*)')
        .eq('match_id', match.id)
        .order('sort_order', { ascending: true })
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .then(({ data }: { data: any[] | null }) => {
          if (data && data.length > 0) {
            const lineup: ActivePlayer[] = data.map(row => ({
              player: row.player as Player,
              status: row.status as 'on_ice' | 'bench',
              player_role: row.player_role as 'A' | 'D' | 'G',
            }))
            applyLineup(lineup)
          } else {
            // Fallback : pas de lineup — tous au banc
            applyLineup([...players].sort((a, b) => a.number - b.number).map(p => ({
              player: p, status: 'bench' as const, player_role: (p.player_role || 'A') as 'A' | 'D' | 'G',
            })))
          }
          setLineupLoaded(true)
        })
    }
  }, [match?.id, match?.status, lineupLoaded, players]) // eslint-disable-line react-hooks/exhaustive-deps

  const permanents = players.filter(p => !p.is_substitute)
  const substitutes = players.filter(p => p.is_substitute)
  const confirmedCount = Object.values(lineupConfig).filter(c => c.included).length
  const onIcePlayers = activeLineup.filter(e => e.status === 'on_ice')
  const benchPlayers = activeLineup.filter(e => e.status === 'bench')
  const allLineupPlayers = activeLineup.map(e => e.player)

  function toggleConfig(id: string) {
    setLineupConfig(prev => ({ ...prev, [id]: { ...prev[id], included: !prev[id]?.included } }))
  }

  function toggleConfigRole(id: string) {
    const cycle: Record<'A' | 'D' | 'G', 'A' | 'D' | 'G'> = { A: 'D', D: 'G', G: 'A' }
    setLineupConfig(prev => ({ ...prev, [id]: { ...prev[id], role: cycle[prev[id]?.role ?? 'A'] } }))
  }

  async function handleMoveToBench(playerId: string) {
    const entry = activeLineup.find(e => e.player.id === playerId)
    if (!entry) return
    setActiveLineup(prev => [...prev.filter(e => e.player.id !== playerId), { ...entry, status: 'bench' }])
    setOnIce(prev => prev.filter(id => id !== playerId))
    if (match) {
      const supabase = createClient()
      await supabase.from('match_lineup')
        .update({ status: 'bench' } as never)
        .eq('match_id', match.id)
        .eq('player_id', playerId)
    }
  }

  async function handleMoveToIce(playerId: string) {
    if (onIcePlayers.length >= 4) return
    setActiveLineup(prev => prev.map(e => e.player.id === playerId ? { ...e, status: 'on_ice' } : e))
    setOnIce(prev => [...prev, playerId])
    if (match) {
      const supabase = createClient()
      await supabase.from('match_lineup')
        .update({ status: 'on_ice' } as never)
        .eq('match_id', match.id)
        .eq('player_id', playerId)
    }
  }

  async function handleStartMatch() {
    if (!opponent.trim() || confirmedCount < 3) return
    setStarting(true)
    try {
      const supabase = createClient()
      const newMatch = await startMatch(opponent.trim())
      const included = players.filter(p => lineupConfig[p.id]?.included)
      if (included.length > 0) {
        const entries = included.map((p, i) => ({
          match_id: newMatch.id,
          player_id: p.id,
          status: p.trio_number === 1 && !p.is_substitute ? 'on_ice' : 'bench',
          player_role: lineupConfig[p.id]?.role || p.player_role || 'A',
          sort_order: i,
        }))
        await supabase.from('match_lineup').insert(entries as never)
      }
    } finally {
      setStarting(false)
    }
  }

  async function handlePenaltyConfirm() {
    if (typeof penaltyStep !== 'string' || penaltyStep === 'closed' || penaltyStep === 'choose') return
    await recordPenalty(penaltyStep, penaltyMinutes)
    setPenaltyStep('closed')
    setPenaltyMinutes(2)
  }

  function renderLineupRow(player: Player) {
    const config = lineupConfig[player.id] ?? { included: !player.is_substitute, role: player.player_role || 'A' }
    const bg = player.color || '#2a7b88'
    const textColor = getContrastTextColor(bg)
    const fg = textColor === 'white' ? '#fff' : '#111'
    const fgMuted = textColor === 'white' ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.5)'
    const fgBadge = textColor === 'white' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.1)'
    return (
      <div key={player.id} style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 10, marginBottom: 6,
        background: config.included ? (player.is_substitute ? `${bg}aa` : bg) : `${bg}2a`,
        border: player.is_substitute && config.included ? `1.5px dashed ${fg === '#fff' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.2)'}` : '1.5px solid transparent',
        opacity: config.included ? 1 : 0.45, transition: 'all 0.15s',
      }}>
        <button onClick={() => toggleConfig(player.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 18, color: config.included ? fg : '#aaa', display: 'flex', alignItems: 'center', minWidth: 22 }}>
          {config.included ? '☑' : '☐'}
        </button>
        <div style={{ color: fgMuted, fontWeight: 900, fontSize: 16, fontStyle: 'italic', minWidth: 32, textAlign: 'right' }}>#{player.number}</div>
        <div style={{ flex: 1, fontWeight: 700, fontSize: 15, color: fg }}>
          {player.name}
          {player.is_substitute && <span style={{ marginLeft: 6, fontSize: 10, color: fgMuted, fontWeight: 800 }}>SUB</span>}
        </div>
        {config.included && (
          <button onClick={() => toggleConfigRole(player.id)} style={{ background: fgBadge, color: fg, borderRadius: 6, padding: '4px 9px', fontSize: 12, fontWeight: 800, border: 'none', cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}>
            {config.role}
          </button>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        Chargement…
      </div>
    )
  }

  // ─── Pas de match actif → écran pré-match ────────────────────────────────────
  if (!match || match.status === 'finished') {
    return (
      <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
        <AppHeader title="Nouveau match" backHref={`/teams/${teamId}`} primaryColor={P} secondaryColor={S} accentColor={A} />
        <div style={{ padding: '24px 16px 100px' }}>
          {match?.status === 'finished' && (
            <div style={{ background: `${S}18`, border: `1px solid ${S}33`, borderRadius: 14, padding: 16, marginBottom: 24, textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: `${A}99`, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 800 }}>Match terminé</div>
              <div style={{ fontSize: 36, fontWeight: 900, fontStyle: 'italic' }}>
                <span style={{ color: A }}>{score.us}</span>
                <span style={{ color: `${S}66`, margin: '0 12px' }}>–</span>
                <span>{score.them}</span>
              </div>
              <div style={{ fontSize: 13, color: `${A}66`, marginTop: 4 }}>vs {match.opponent}</div>
            </div>
          )}
          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 8, display: 'block' }}>Équipe adversaire</label>
            <input
              style={{ background: `${P}cc`, border: `1px solid ${S}55`, borderRadius: 12, padding: '14px 16px', color: '#e0f0f3', fontSize: 16, width: '100%', boxSizing: 'border-box', fontFamily: 'var(--font-barlow-condensed)', outline: 'none' }}
              placeholder="Ex: Les Dragons"
              value={opponent}
              onChange={e => setOpponent(e.target.value)}
            />
          </div>
          {players.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A, opacity: 0.75, marginBottom: 10 }}>
                Joueurs confirmés · {Object.entries(lineupConfig).filter(([id, c]) => c.included && !players.find(p => p.id === id)?.is_substitute).length}/{permanents.length}
              </div>
              {permanents.map(p => renderLineupRow(p))}
              {substitutes.length > 0 && (
                <>
                  <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A, opacity: 0.5, margin: '16px 0 10px' }}>Remplaçants disponibles</div>
                  {substitutes.map(p => renderLineupRow(p))}
                </>
              )}
            </div>
          )}
          <button
            onClick={handleStartMatch}
            disabled={!opponent.trim() || confirmedCount < 3 || starting}
            style={{
              background: `linear-gradient(135deg, ${S}, ${S}bb)`, color: '#fff', border: 'none', borderRadius: 12, padding: '14px 20px',
              fontSize: 16, fontWeight: 800, cursor: opponent.trim() && confirmedCount >= 3 ? 'pointer' : 'not-allowed',
              width: '100%', opacity: opponent.trim() && confirmedCount >= 3 ? 1 : 0.4,
              textTransform: 'uppercase', fontStyle: 'italic', letterSpacing: '0.8px',
              fontFamily: 'var(--font-barlow-condensed)', boxShadow: `0 4px 20px ${S}33`,
            }}
          >
            {starting ? 'Démarrage…' : confirmedCount < 3 ? `Sélectionne ≥3 joueurs (${confirmedCount})` : '▶ Commencer le match'}
          </button>
        </div>
      </div>
    )
  }

  // ─── Match actif — 2 zones ────────────────────────────────────────────────────
  const reversedEvents = [...events].reverse()

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
      <AppHeader
        title="Match en cours"
        backHref={`/teams/${teamId}`}
        primaryColor={P} secondaryColor={S} accentColor={A}
        right={
          <button
            onClick={undoLast}
            disabled={events.length === 0}
            style={{ background: events.length > 0 ? '#fbbf2433' : `${S}22`, color: events.length > 0 ? '#fbbf24' : `${S}44`, border: 'none', borderRadius: 8, padding: '8px 10px', cursor: events.length > 0 ? 'pointer' : 'default', display: 'flex', alignItems: 'center' }}
          >
            <RotateCcw size={18} strokeWidth={2.5} />
          </button>
        }
      />

      <div style={{ padding: '12px 16px 100px' }}>

        {/* Scoreboard */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, padding: '14px 16px', background: `linear-gradient(135deg, ${P}ee, ${S}15)`, borderRadius: 20, marginBottom: 12, border: `1px solid ${S}25` }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A }}>{team?.name}</div>
            <div style={{ fontSize: 48, fontWeight: 900, lineHeight: 1, fontStyle: 'italic', color: A }}>{score.us}</div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 300, color: `${S}55`, fontStyle: 'italic' }}>vs</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A }}>{match.opponent}</div>
            <div style={{ fontSize: 48, fontWeight: 900, lineHeight: 1, fontStyle: 'italic' }}>{score.them}</div>
          </div>
        </div>

        {/* SUR LE JEU */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: '#4ade80', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            🟢 Sur le jeu
            <span style={{ opacity: 0.7 }}>· {onIcePlayers.length}/4</span>
          </div>
          <div style={{ background: '#4ade8010', borderRadius: 14, padding: 8, border: '1px solid #4ade8022', minHeight: 56 }}>
            {onIcePlayers.map(e => (
              <PlayerRow
                key={e.player.id} entry={e}
                onGoal={() => recordGoalFor(e.player.id)}
                onAssist={() => recordAssist(e.player.id)}
                onToBench={() => handleMoveToBench(e.player.id)}
              />
            ))}
            {onIcePlayers.length === 0 && (
              <div style={{ textAlign: 'center', color: '#4ade8033', fontSize: 13, fontStyle: 'italic', fontWeight: 700, padding: '10px 0' }}>
                Aucun joueur sur le jeu
              </div>
            )}
          </div>
        </div>

        {/* BANC */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: `${S}99`, marginBottom: 6 }}>
            ⬜ Banc · {benchPlayers.length}
          </div>
          <div style={{ background: `${S}0a`, borderRadius: 14, padding: 8, border: `1px solid ${S}18`, minHeight: 48 }}>
            {benchPlayers.map(e => (
              <PlayerRow
                key={e.player.id} entry={e}
                onGoal={() => recordGoalFor(e.player.id)}
                onAssist={() => recordAssist(e.player.id)}
                onToIce={onIcePlayers.length < 4 && e.player_role !== 'G' ? () => handleMoveToIce(e.player.id) : undefined}
              />
            ))}
            {benchPlayers.length === 0 && (
              <div style={{ textAlign: 'center', color: `${S}33`, fontSize: 13, fontStyle: 'italic', fontWeight: 700, padding: '10px 0' }}>
                Banc vide
              </div>
            )}
          </div>
        </div>

        {/* But contre + Punition */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button
            onClick={recordGoalAgainst}
            style={{ flex: 2, padding: '12px 10px', fontSize: 13, fontWeight: 800, background: 'linear-gradient(135deg, #dc2626, #991b1b)', color: '#fff', border: 'none', borderRadius: 12, cursor: 'pointer', textTransform: 'uppercase', fontStyle: 'italic', letterSpacing: '0.5px', boxShadow: '0 3px 12px #dc262633', fontFamily: 'var(--font-barlow-condensed)' }}
          >
            🚨 But contre{onIce.length > 0 ? ` (−1 × ${onIce.length})` : ''}
          </button>
          <button
            onClick={() => setPenaltyStep('choose')}
            style={{ flex: 1, padding: '12px 10px', fontSize: 13, fontWeight: 800, background: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff', border: 'none', borderRadius: 12, cursor: 'pointer', textTransform: 'uppercase', fontStyle: 'italic', letterSpacing: '0.5px', boxShadow: '0 3px 12px #f9731633', fontFamily: 'var(--font-barlow-condensed)' }}
          >
            📋 Punition
          </button>
        </div>

        {/* Penalty panel */}
        {penaltyStep !== 'closed' && (
          <div style={{ background: `${P}ee`, borderRadius: 14, padding: 14, border: '1px solid #f9731655', marginBottom: 12 }}>
            {penaltyStep === 'choose' ? (
              <>
                <div style={{ fontSize: 11, color: '#fb923c', fontWeight: 800, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1.5px' }}>Quel joueur?</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 8 }}>
                  {allLineupPlayers.map(p => (
                    <button key={p.id} onClick={() => setPenaltyStep(p.id)} style={{ background: '#f9731618', border: '1px solid #f9731644', borderRadius: 14, padding: '12px 4px', color: '#fff', cursor: 'pointer', textAlign: 'center', fontFamily: 'var(--font-barlow-condensed)' }}>
                      <div style={{ fontWeight: 900, fontSize: 18, fontStyle: 'italic', color: '#fdba74' }}>{p.number}</div>
                      <div style={{ fontSize: 10, color: '#fb923c88', marginTop: 2 }}>{p.name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>
                <button onClick={() => setPenaltyStep('closed')} style={{ background: `${S}33`, color: '#fff', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', width: '100%', fontFamily: 'var(--font-barlow-condensed)' }}>Annuler</button>
              </>
            ) : (
              <>
                <div style={{ fontSize: 11, color: '#fb923c', fontWeight: 800, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                  #{allLineupPlayers.find(p => p.id === penaltyStep)?.number} — Durée
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 12 }}>
                  <button onClick={() => setPenaltyMinutes(m => Math.max(1, m - 1))} style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid #f9731655', background: '#f9731622', color: '#fb923c', fontSize: 24, fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)' }}>−</button>
                  <div style={{ textAlign: 'center', minWidth: 60 }}>
                    <div style={{ fontSize: 36, fontWeight: 900, fontStyle: 'italic', color: '#fb923c' }}>{penaltyMinutes}</div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#fb923c88', textTransform: 'uppercase', letterSpacing: '1px' }}>min</div>
                  </div>
                  <button onClick={() => setPenaltyMinutes(m => m + 1)} style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid #f9731655', background: '#f9731622', color: '#fb923c', fontSize: 24, fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)' }}>+</button>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={handlePenaltyConfirm} style={{ flex: 1, background: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 0', fontSize: 13, fontWeight: 800, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', fontStyle: 'italic' }}>Confirmer</button>
                  <button onClick={() => { setPenaltyStep('closed'); setPenaltyMinutes(2) }} style={{ background: `${S}33`, color: '#fff', border: 'none', borderRadius: 12, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}>Annuler</button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Journal */}
        <button onClick={() => setShowLog(v => !v)} style={{ background: 'none', border: 'none', color: `${A}88`, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)', padding: '8px 0', width: '100%', textAlign: 'left' }}>
          {showLog ? '▾' : '▸'} Journal ({events.length})
        </button>
        {showLog && (
          <div style={{ marginTop: 4 }}>
            {reversedEvents.length === 0 && <div style={{ color: `${S}44`, padding: 16, textAlign: 'center', fontSize: 12 }}>Aucun événement</div>}
            {reversedEvents.map((e, i) => {
              const player = allLineupPlayers.find(p => p.id === e.player_id)
              const dotColor = e.type === 'goal' ? '#4ade80' : e.type === 'opponent_goal' ? '#f87171' : e.type === 'assist' ? '#38bdf8' : '#fb923c'
              const time = new Date(e.created_at).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })
              return (
                <div key={e.id ?? i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '6px 0', borderBottom: `1px solid ${S}0a`, fontSize: 13 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: dotColor, marginTop: 4, flexShrink: 0, boxShadow: `0 0 6px ${dotColor}66` }} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>
                      {e.type === 'goal' && `🥅 #${player?.number} ${player?.name}`}
                      {e.type === 'opponent_goal' && '🚨 But contre'}
                      {e.type === 'assist' && `🏒 #${player?.number} ${player?.name}`}
                      {e.type === 'penalty' && `📋 ${e.penalty_minutes}m — #${player?.number} ${player?.name}`}
                    </span>
                    <span style={{ fontSize: 10, color: `${A}44`, marginLeft: 8 }}>{time}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Terminer */}
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${S}22` }}>
          <button onClick={endMatch} style={{ background: `${S}22`, color: `${A}88`, border: `1px solid ${S}33`, borderRadius: 12, padding: '12px 20px', fontSize: 13, fontWeight: 700, cursor: 'pointer', width: '100%', textTransform: 'uppercase', letterSpacing: '0.8px', fontFamily: 'var(--font-barlow-condensed)' }}>
            Terminer le match
          </button>
        </div>

      </div>
    </div>
  )
}
