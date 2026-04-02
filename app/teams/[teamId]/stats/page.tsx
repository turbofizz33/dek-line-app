'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'
import { createClient } from '@/lib/supabase/client'
import type { Match, MatchEvent } from '@/lib/types'
import type { PlayerStats } from '@/hooks/use-match'

function computeStats(events: MatchEvent[]): Record<string, PlayerStats> {
  const stats: Record<string, PlayerStats> = {}
  const ensure = (id: string) => {
    if (!stats[id]) stats[id] = { goals: 0, assists: 0, plusMinus: 0, pim: 0 }
  }
  for (const evt of events) {
    if (evt.type === 'goal' && evt.player_id) {
      ensure(evt.player_id)
      stats[evt.player_id].goals += 1
      evt.on_ice_player_ids.forEach(id => { ensure(id); stats[id].plusMinus += 1 })
    } else if (evt.type === 'opponent_goal') {
      evt.on_ice_player_ids.forEach(id => { ensure(id); stats[id].plusMinus -= 1 })
    } else if (evt.type === 'assist' && evt.player_id) {
      ensure(evt.player_id)
      stats[evt.player_id].assists += 1
    } else if (evt.type === 'penalty' && evt.player_id) {
      ensure(evt.player_id)
      stats[evt.player_id].pim += (evt.penalty_minutes ?? 0)
    }
  }
  return stats
}

export default function StatsPage() {
  const { teamId } = useParams<{ teamId: string }>()
  const { team } = useTeam(teamId)
  const { players } = usePlayers(teamId)
  const [match, setMatch] = useState<Match | null>(null)
  const [stats, setStats] = useState<Record<string, PlayerStats>>({})
  const [score, setScore] = useState({ us: 0, them: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: matchData } = await supabase
        .from('matches')
        .select('*')
        .eq('team_id', teamId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!matchData) { setLoading(false); return }
      setMatch(matchData as Match)

      const { data: evtData } = await supabase
        .from('match_events')
        .select('*')
        .eq('match_id', matchData.id)
        .order('created_at', { ascending: true })

      const events = (evtData ?? []) as MatchEvent[]
      setStats(computeStats(events))
      setScore({
        us: events.filter(e => e.type === 'goal').length,
        them: events.filter(e => e.type === 'opponent_goal').length,
      })
      setLoading(false)
    }
    load()
  }, [teamId])

  const P = team?.primary_color ?? '#132f38'
  const S = team?.secondary_color ?? '#2a7b88'
  const A = team?.accent_color ?? '#7ecfd6'

  const rows = players
    .map(p => ({ ...p, ...(stats[p.id] ?? { goals: 0, assists: 0, plusMinus: 0, pim: 0 }) }))
    .sort((a, b) => (b.goals + b.assists) - (a.goals + a.assists))

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        Chargement…
      </div>
    )
  }

  const thStyle: React.CSSProperties = {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '1px',
    color: A,
    padding: '10px 6px',
  }

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
      <AppHeader
        title="Statistiques"
        backHref={`/teams/${teamId}`}
        primaryColor={P}
        secondaryColor={S}
        accentColor={A}
      />

      <div style={{ padding: '16px 16px 100px' }}>
        {/* Match context */}
        {match ? (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: `${A}88`, marginBottom: 6 }}>
              Dernier match
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: `${S}18`, border: `1px solid ${S}33`, borderRadius: 14, padding: '12px 16px' }}>
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 2 }}>{team?.name}</div>
                <div style={{ fontSize: 36, fontWeight: 900, fontStyle: 'italic', color: A, lineHeight: 1 }}>{score.us}</div>
              </div>
              <div style={{ fontSize: 16, color: `${S}66`, fontStyle: 'italic' }}>vs</div>
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 2 }}>{match.opponent}</div>
                <div style={{ fontSize: 36, fontWeight: 900, fontStyle: 'italic', lineHeight: 1 }}>{score.them}</div>
              </div>
              <div style={{ fontSize: 11, color: `${A}55`, textAlign: 'right', flexShrink: 0 }}>
                {new Date(match.date).toLocaleDateString('fr-CA', { month: 'short', day: 'numeric' })}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ color: `${S}66`, padding: '40px 0', textAlign: 'center', fontWeight: 700, fontStyle: 'italic' }}>
            Aucun match enregistré
          </div>
        )}

        {/* Stats table */}
        {match && (
          <div style={{ overflowX: 'auto', borderRadius: 14, border: `1px solid ${S}18` }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 2px', minWidth: 320 }}>
              <thead>
                <tr style={{ background: P }}>
                  <th style={{ ...thStyle, textAlign: 'left', paddingLeft: 14 }}>#</th>
                  <th style={{ ...thStyle, textAlign: 'left' }}>Joueur</th>
                  <th style={thStyle}>B</th>
                  <th style={thStyle}>A</th>
                  <th style={{ ...thStyle, color: A, fontSize: 13 }}>PTS</th>
                  <th style={thStyle}>+/−</th>
                  <th style={{ ...thStyle, color: '#fb923c' }}>PIM</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => {
                  const pts = p.goals + p.assists
                  const pmColor = p.plusMinus > 0 ? '#4ade80' : p.plusMinus < 0 ? '#f87171' : `${A}66`
                  return (
                    <tr
                      key={p.id}
                      style={{ background: i % 2 === 0 ? `${S}0a` : 'transparent' }}
                    >
                      <td style={{ padding: '12px 6px 12px 14px' }}>
                        <span style={{ background: S, color: '#fff', borderRadius: 20, padding: '2px 10px', fontSize: 13, fontWeight: 900, fontStyle: 'italic' }}>
                          {p.number}
                        </span>
                      </td>
                      <td style={{ padding: '12px 6px', fontWeight: 800, fontSize: 14 }}>{p.name}</td>
                      <td style={{ textAlign: 'center', padding: '12px 6px', fontSize: 16, fontWeight: 700 }}>{p.goals}</td>
                      <td style={{ textAlign: 'center', padding: '12px 6px', fontSize: 16, fontWeight: 700 }}>{p.assists}</td>
                      <td style={{ textAlign: 'center', padding: '12px 6px', fontSize: 20, fontWeight: 900, fontStyle: 'italic', color: A }}>{pts}</td>
                      <td style={{ textAlign: 'center', padding: '12px 6px', fontSize: 16, fontWeight: 800, color: pmColor }}>
                        {p.plusMinus > 0 ? '+' : ''}{p.plusMinus}
                      </td>
                      <td style={{ textAlign: 'center', padding: '12px 6px', fontSize: 16, fontWeight: 700, color: p.pim > 0 ? '#fb923c' : `${A}44` }}>
                        {p.pim}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
