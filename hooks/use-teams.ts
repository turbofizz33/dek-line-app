'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Team } from '@/lib/types'

export function useTeams() {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .order('created_at', { ascending: true })

    if (error) setError(error.message)
    else setTeams((data ?? []) as Team[])
    setLoading(false)
  }, [])

  useEffect(() => { refetch() }, [refetch])

  async function addTeam(input: Omit<Team, 'id' | 'created_at'>) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('teams')
      .insert(input as never)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const team = data as Team
    setTeams(prev => [...prev, team])
    return team
  }

  async function updateTeam(id: string, updates: Partial<Omit<Team, 'id' | 'created_at'>>) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('teams')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const team = data as Team
    setTeams(prev => prev.map(t => t.id === id ? team : t))
    return team
  }

  async function deleteTeam(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from('teams').delete().eq('id', id)
    if (error) throw new Error(error.message)
    setTeams(prev => prev.filter(t => t.id !== id))
  }

  return { teams, loading, error, addTeam, updateTeam, deleteTeam, refetch }
}
