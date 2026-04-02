'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { RotateCcw } from 'lucide-react'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'
import { useMatch } from '@/hooks/use-match'

export default function MatchPage() {
  const { teamId } = useParams<{ teamId: string }>()
  const { team } = useTeam(teamId)
  const { players } = usePlayers(teamId)
  const {
    match, matchStats, onIce, score, loading,
    startMatch, toggleOnIce,
    recordGoalFor, recordAssist, recordGoalAgainst,
    recordPenalty, undoLast, endMatch, events,
  } = useMatch(teamId)

  const [opponent, setOpponent] = useState('')
  const [starting, setStarting] = useState(false)
  const [penaltyStep, setPenaltyStep] = useState<'closed' | 'choose' | string>('closed')
  const [penaltyMinutes, setPenaltyMinutes] = useState(2)
  const [showLog, setShowLog] = useState(false)

  const P = team?.primary_color ?? '#132f38'
  const S = team?.secondary_color ?? '#2a7b88'
  const A = team?.accent_color ?? '#7ecfd6'

  const sortedPlayers = [...players].sort((a, b) => a.number - b.number)

  async function handleStartMatch() {
    if (!opponent.trim()) return
    setStarting(true)
    try {
      await startMatch(opponent.trim())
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

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        Chargement…
      </div>
    )
  }

  // ─── No active match → Start screen ──────────────────────────────────────────
  if (!match || match.status === 'finished') {
    return (
      <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
        <AppHeader
          title="Nouveau match"
          backHref={`/teams/${teamId}`}
          primaryColor={P}
          secondaryColor={S}
          accentColor={A}
        />
        <div style={{ padding: '32px 16px' }}>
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

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 8, display: 'block' }}>
              Équipe adversaire
            </label>
            <input
              style={{ background: `${P}cc`, border: `1px solid ${S}55`, borderRadius: 12, padding: '14px 16px', color: '#e0f0f3', fontSize: 16, width: '100%', boxSizing: 'border-box', fontFamily: 'var(--font-barlow-condensed)', outline: 'none' }}
              placeholder="Ex: Les Dragons"
              value={opponent}
              onChange={e => setOpponent(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleStartMatch()}
            />
          </div>

          <button
            onClick={handleStartMatch}
            disabled={!opponent.trim() || starting}
            style={{
              background: `linear-gradient(135deg, ${S}, ${S}bb)`,
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              padding: '14px 20px',
              fontSize: 16,
              fontWeight: 800,
              cursor: opponent.trim() ? 'pointer' : 'not-allowed',
              width: '100%',
              opacity: opponent.trim() ? 1 : 0.5,
              textTransform: 'uppercase',
              fontStyle: 'italic',
              letterSpacing: '0.8px',
              fontFamily: 'var(--font-barlow-condensed)',
              boxShadow: `0 4px 20px ${S}33`,
            }}
          >
            {starting ? 'Démarrage…' : '▶ Commencer le match'}
          </button>
        </div>
      </div>
    )
  }

  // ─── Active match UI ──────────────────────────────────────────────────────────
  const reversedEvents = [...events].reverse()

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
      <AppHeader
        title="Match en cours"
        backHref={`/teams/${teamId}`}
        primaryColor={P}
        secondaryColor={S}
        accentColor={A}
        right={
          <button
            onClick={undoLast}
            disabled={events.length === 0}
            title="Annuler le dernier événement"
            style={{
              background: events.length > 0 ? '#fbbf2433' : `${S}22`,
              color: events.length > 0 ? '#fbbf24' : `${S}44`,
              border: 'none',
              borderRadius: 8,
              padding: '8px 10px',
              cursor: events.length > 0 ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <RotateCcw size={18} strokeWidth={2.5} />
          </button>
        }
      />

      <div style={{ padding: '12px 16px 100px' }}>

        {/* ── Scoreboard ─────────────────────────────────────────────────────── */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          padding: '14px 16px',
          background: `linear-gradient(135deg, ${P}ee, ${S}15)`,
          borderRadius: 20,
          marginBottom: 12,
          border: `1px solid ${S}25`,
        }}>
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

        {/* ── Column headers ──────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr 56px 56px 56px', gap: 0, padding: '4px 8px 2px', marginBottom: 2 }}>
          {['', 'Joueur', 'Sur jeu', '🥅', '🏒'].map((h, i) => (
            <div key={i} style={{
              fontSize: 9, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px',
              color: i === 3 ? '#4ade80' : i === 4 ? '#7dd3fc' : `${A}99`,
              textAlign: i > 1 ? 'center' : 'left',
              paddingLeft: i === 1 ? 4 : 0,
            }}>{h}</div>
          ))}
        </div>

        {/* ── Player rows ─────────────────────────────────────────────────────── */}
        <div style={{ marginBottom: 12 }}>
          {sortedPlayers.map(p => {
            const isOn = onIce.includes(p.id)
            const canToggle = isOn || onIce.length < 4
            const stats = matchStats[p.id] ?? { goals: 0, assists: 0, plusMinus: 0, pim: 0 }
            const hasMiniStats = stats.goals > 0 || stats.assists > 0 || stats.pim > 0 || stats.plusMinus !== 0

            return (
              <div
                key={p.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '32px 1fr 56px 56px 56px',
                  gap: 0,
                  alignItems: 'center',
                  padding: '0 4px',
                  background: isOn ? `${S}22` : 'transparent',
                  borderLeft: isOn ? `3px solid ${A}` : '3px solid transparent',
                  borderBottom: `1px solid ${S}12`,
                  transition: 'all 0.15s',
                }}
              >
                {/* Number */}
                <div style={{ fontWeight: 900, fontSize: 16, fontStyle: 'italic', color: isOn ? A : `${A}66`, textAlign: 'center' }}>
                  {p.number}
                </div>

                {/* Name + mini stats */}
                <div style={{ padding: '10px 4px', overflow: 'hidden' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                  {hasMiniStats && (
                    <div style={{ fontSize: 10, marginTop: 1 }}>
                      {stats.goals > 0 && <span style={{ color: '#4ade80' }}>{stats.goals}B </span>}
                      {stats.assists > 0 && <span style={{ color: '#7dd3fc' }}>{stats.assists}A </span>}
                      <span style={{ color: stats.plusMinus > 0 ? '#4ade80' : stats.plusMinus < 0 ? '#f87171' : `${A}55` }}>
                        {stats.plusMinus > 0 ? '+' : ''}{stats.plusMinus}
                      </span>
                      {stats.pim > 0 && <span style={{ color: '#fb923c' }}> {stats.pim}pim</span>}
                    </div>
                  )}
                </div>

                {/* Toggle on ice */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    onClick={() => canToggle && toggleOnIce(p.id)}
                    style={{
                      width: 40, height: 40, borderRadius: 10,
                      background: isOn ? `linear-gradient(135deg, ${S}, ${A}66)` : `${P}cc`,
                      border: isOn ? `2px solid ${A}` : `2px solid ${S}25`,
                      color: isOn ? '#fff' : `${S}66`,
                      fontSize: 16,
                      cursor: canToggle ? 'pointer' : 'default',
                      opacity: canToggle ? 1 : 0.2,
                      boxShadow: isOn ? `0 0 10px ${S}66` : 'none',
                      transition: 'all 0.15s',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    {isOn ? '✓' : ''}
                  </button>
                </div>

                {/* Goal button */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    onClick={() => recordGoalFor(p.id)}
                    style={{
                      width: 40, height: 40, borderRadius: 10,
                      background: '#4ade8018', border: '1px solid #4ade8044',
                      fontSize: 20, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.1s',
                    }}
                  >
                    🥅
                  </button>
                </div>

                {/* Assist button */}
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    onClick={() => recordAssist(p.id)}
                    style={{
                      width: 40, height: 40, borderRadius: 10,
                      background: '#38bdf818', border: '1px solid #38bdf844',
                      fontSize: 18, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.1s',
                    }}
                  >
                    🏒
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* ── On ice indicator ────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0 12px', padding: '8px 12px', background: `${S}11`, borderRadius: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: `${A}88`, flexShrink: 0 }}>
            Sur le jeu ({onIce.length}/4)
          </div>
          <div style={{ display: 'flex', gap: 6, flex: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {onIce.map(pid => {
              const player = players.find(p => p.id === pid)
              return player ? (
                <div key={pid} style={{ background: `${S}55`, borderRadius: 8, padding: '3px 8px', fontSize: 12, fontWeight: 800, fontStyle: 'italic', color: '#fff', border: `1px solid ${A}44` }}>
                  #{player.number}
                </div>
              ) : null
            })}
            {onIce.length === 0 && <div style={{ fontSize: 11, color: `${S}44`, fontStyle: 'italic' }}>Aucun joueur sélectionné</div>}
          </div>
        </div>

        {/* ── Action buttons ──────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <button
            onClick={recordGoalAgainst}
            style={{
              flex: 2, padding: '12px 10px', fontSize: 13, fontWeight: 800,
              background: 'linear-gradient(135deg, #dc2626, #991b1b)',
              color: '#fff', border: 'none', borderRadius: 12,
              cursor: 'pointer', textTransform: 'uppercase', fontStyle: 'italic',
              letterSpacing: '0.5px', boxShadow: '0 3px 12px #dc262633',
              fontFamily: 'var(--font-barlow-condensed)',
            }}
          >
            🚨 But contre{onIce.length > 0 ? ` (−1 × ${onIce.length})` : ''}
          </button>
          <button
            onClick={() => setPenaltyStep('choose')}
            style={{
              flex: 1, padding: '12px 10px', fontSize: 13, fontWeight: 800,
              background: 'linear-gradient(135deg, #f97316, #ea580c)',
              color: '#fff', border: 'none', borderRadius: 12,
              cursor: 'pointer', textTransform: 'uppercase', fontStyle: 'italic',
              letterSpacing: '0.5px', boxShadow: '0 3px 12px #f9731633',
              fontFamily: 'var(--font-barlow-condensed)',
            }}
          >
            📋 Punition
          </button>
        </div>

        {/* ── Penalty panel ───────────────────────────────────────────────────── */}
        {penaltyStep !== 'closed' && (
          <div style={{ background: `${P}ee`, borderRadius: 14, padding: 14, border: '1px solid #f9731655', marginBottom: 12, animation: 'slideUp 0.2s ease' }}>
            {penaltyStep === 'choose' ? (
              <>
                <div style={{ fontSize: 11, color: '#fb923c', fontWeight: 800, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                  Quel joueur?
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 8 }}>
                  {sortedPlayers.map(p => (
                    <button
                      key={p.id}
                      onClick={() => setPenaltyStep(p.id)}
                      style={{
                        background: '#f9731618', border: '1px solid #f9731644',
                        borderRadius: 14, padding: '12px 4px', color: '#fff',
                        cursor: 'pointer', textAlign: 'center',
                        fontFamily: 'var(--font-barlow-condensed)',
                      }}
                    >
                      <div style={{ fontWeight: 900, fontSize: 18, fontStyle: 'italic', color: '#fdba74' }}>{p.number}</div>
                      <div style={{ fontSize: 10, color: '#fb923c88', marginTop: 2 }}>{p.name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setPenaltyStep('closed')}
                  style={{ background: `${S}33`, color: '#fff', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', width: '100%', fontFamily: 'var(--font-barlow-condensed)' }}
                >
                  Annuler
                </button>
              </>
            ) : (
              <>
                <div style={{ fontSize: 11, color: '#fb923c', fontWeight: 800, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                  #{sortedPlayers.find(p => p.id === penaltyStep)?.number} — Durée
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 12 }}>
                  <button
                    onClick={() => setPenaltyMinutes(m => Math.max(1, m - 1))}
                    style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid #f9731655', background: '#f9731622', color: '#fb923c', fontSize: 24, fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)' }}
                  >−</button>
                  <div style={{ textAlign: 'center', minWidth: 60 }}>
                    <div style={{ fontSize: 36, fontWeight: 900, fontStyle: 'italic', color: '#fb923c' }}>{penaltyMinutes}</div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#fb923c88', textTransform: 'uppercase', letterSpacing: '1px' }}>min</div>
                  </div>
                  <button
                    onClick={() => setPenaltyMinutes(m => m + 1)}
                    style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid #f9731655', background: '#f9731622', color: '#fb923c', fontSize: 24, fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)' }}
                  >+</button>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    onClick={handlePenaltyConfirm}
                    style={{ flex: 1, background: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 0', fontSize: 13, fontWeight: 800, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', fontStyle: 'italic' }}
                  >
                    Confirmer
                  </button>
                  <button
                    onClick={() => { setPenaltyStep('closed'); setPenaltyMinutes(2) }}
                    style={{ background: `${S}33`, color: '#fff', border: 'none', borderRadius: 12, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}
                  >
                    Annuler
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Event log ───────────────────────────────────────────────────────── */}
        <button
          onClick={() => setShowLog(v => !v)}
          style={{ background: 'none', border: 'none', color: `${A}88`, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)', padding: '8px 0', width: '100%', textAlign: 'left' }}
        >
          {showLog ? '▾' : '▸'} Journal ({events.length})
        </button>

        {showLog && (
          <div style={{ marginTop: 4 }}>
            {reversedEvents.length === 0 && (
              <div style={{ color: `${S}44`, padding: 16, textAlign: 'center', fontSize: 12 }}>Aucun événement</div>
            )}
            {reversedEvents.map((e, i) => {
              const player = players.find(p => p.id === e.player_id)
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

        {/* ── End match button ─────────────────────────────────────────────────── */}
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${S}22` }}>
          <button
            onClick={endMatch}
            style={{
              background: `${S}22`,
              color: `${A}88`,
              border: `1px solid ${S}33`,
              borderRadius: 12,
              padding: '12px 20px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              width: '100%',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              fontFamily: 'var(--font-barlow-condensed)',
            }}
          >
            Terminer le match
          </button>
        </div>

      </div>
    </div>
  )
}
