'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Match } from '@/lib/types'

export interface MatchFormData {
  opponent: string
  date: string       // ISO datetime string
  end_date?: string
  location?: string
  notes?: string
  source?: string
}

export function useMatches(teamId: string) {
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('matches')
      .select('*')
      .eq('team_id', teamId)
      .order('date', { ascending: true })
    setMatches((data ?? []) as Match[])
    setLoading(false)
  }, [teamId])

  useEffect(() => { load() }, [load])

  async function addMatch(form: MatchFormData): Promise<Match> {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('matches')
      .insert({
        team_id: teamId,
        opponent: form.opponent,
        date: form.date,
        end_date: form.end_date ?? null,
        location: form.location ?? null,
        notes: form.notes ?? null,
        source: form.source ?? 'manual',
        score_us: 0,
        score_them: 0,
        status: 'upcoming',
      } as never)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const newMatch = data as Match
    setMatches(prev => [...prev, newMatch].sort((a, b) => a.date.localeCompare(b.date)))
    return newMatch
  }

  async function updateMatch(id: string, form: Partial<MatchFormData>) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('matches')
      .update(form as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const updated = data as Match
    setMatches(prev => prev.map(m => m.id === id ? updated : m).sort((a, b) => a.date.localeCompare(b.date)))
  }

  async function deleteMatch(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from('matches').delete().eq('id', id)
    if (error) throw new Error(error.message)
    setMatches(prev => prev.filter(m => m.id !== id))
  }

  async function importFromIcal(entries: Array<{
    opponent: string; date: string; end_date?: string | null
    location?: string; notes?: string; ical_uid: string
  }>) {
    const supabase = createClient()
    const rows = entries.map(e => ({
      team_id: teamId,
      opponent: e.opponent,
      date: e.date,
      end_date: e.end_date ?? null,
      location: e.location ?? null,
      notes: e.notes ?? null,
      ical_uid: e.ical_uid,
      source: 'webcal',
      score_us: 0,
      score_them: 0,
      status: 'upcoming',
    }))
    const { error } = await supabase.from('matches').insert(rows as never)
    if (error) throw new Error(error.message)
    await load()
  }

  return { matches, loading, addMatch, updateMatch, deleteMatch, importFromIcal, reload: load }
}
