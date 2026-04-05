'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Match, MatchEvent } from '@/lib/types'

export interface PlayerStats {
  goals: number
  assists: number
  plusMinus: number
  pim: number
}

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

function computeScore(events: MatchEvent[]): { us: number; them: number } {
  let us = 0, them = 0
  for (const evt of events) {
    if (evt.type === 'goal') us += 1
    else if (evt.type === 'opponent_goal') them += 1
  }
  return { us, them }
}

export function useMatch(teamId: string) {
  const [match, setMatch] = useState<Match | null>(null)
  const [events, setEvents] = useState<MatchEvent[]>([])
  const [onIce, setOnIce] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const loadMatch = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()

    const { data: matchData } = await supabase
      .from('matches')
      .select('*')
      .eq('team_id', teamId)
      .in('status', ['upcoming', 'live'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (matchData) {
      setMatch(matchData as Match)
      const { data: evtData } = await supabase
        .from('match_events')
        .select('*')
        .eq('match_id', matchData.id)
        .order('created_at', { ascending: true })
      setEvents((evtData ?? []) as MatchEvent[])
    } else {
      setMatch(null)
      setEvents([])
    }

    setLoading(false)
  }, [teamId])

  useEffect(() => { loadMatch() }, [loadMatch])

  const matchStats = computeStats(events)
  const score = computeScore(events)

  async function startMatch(opponent: string) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('matches')
      .insert({
        team_id: teamId,
        opponent,
        date: new Date().toISOString(),
        score_us: 0,
        score_them: 0,
        status: 'live',
      } as never)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const newMatch = data as Match
    setMatch(newMatch)
    setEvents([])
    setOnIce([])
    return newMatch
  }

  function toggleOnIce(playerId: string) {
    setOnIce(prev => {
      if (prev.includes(playerId)) return prev.filter(id => id !== playerId)
      if (prev.length >= 4) return prev
      return [...prev, playerId]
    })
  }

  async function addEvent(evt: Omit<MatchEvent, 'id' | 'created_at'>) {
    if (!match) return
    const supabase = createClient()
    const { data, error } = await supabase
      .from('match_events')
      .insert(evt as never)
      .select()
      .single()
    if (error) throw new Error(error.message)
    setEvents(prev => [...prev, data as MatchEvent])
  }

  async function recordGoalFor(playerId: string) {
    if (!match) return
    await addEvent({
      match_id: match.id,
      type: 'goal',
      player_id: playerId,
      on_ice_player_ids: [...onIce],
      penalty_minutes: null,
    })
  }

  async function recordAssist(playerId: string) {
    if (!match) return
    await addEvent({
      match_id: match.id,
      type: 'assist',
      player_id: playerId,
      on_ice_player_ids: [],
      penalty_minutes: null,
    })
  }

  async function recordGoalAgainst() {
    if (!match) return
    await addEvent({
      match_id: match.id,
      type: 'opponent_goal',
      player_id: null,
      on_ice_player_ids: [...onIce],
      penalty_minutes: null,
    })
  }

  async function recordPenalty(playerId: string, minutes: number) {
    if (!match) return
    await addEvent({
      match_id: match.id,
      type: 'penalty',
      player_id: playerId,
      on_ice_player_ids: [],
      penalty_minutes: minutes,
    })
  }

  async function undoLast() {
    if (events.length === 0) return
    const last = events[events.length - 1]
    const supabase = createClient()
    await supabase.from('match_events').delete().eq('id', last.id)
    setEvents(prev => prev.slice(0, -1))
  }

  async function endMatch() {
    if (!match) return
    const finalScore = computeScore(events)
    const supabase = createClient()
    await supabase.from('matches').update({
      status: 'finished',
      score_us: finalScore.us,
      score_them: finalScore.them,
    } as never).eq('id', match.id)
    setMatch(prev => prev ? { ...prev, status: 'finished', score_us: finalScore.us, score_them: finalScore.them } : null)
  }

  return {
    match,
    events,
    matchStats,
    onIce,
    score,
    loading,
    startMatch,
    toggleOnIce,
    setOnIce,
    recordGoalFor,
    recordAssist,
    recordGoalAgainst,
    recordPenalty,
    undoLast,
    endMatch,
    reload: loadMatch,
  }
}
