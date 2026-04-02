'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Player } from '@/lib/types'

export function usePlayers(teamId: string) {
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('team_id', teamId)
      .order('number', { ascending: true })

    if (error) setError(error.message)
    else setPlayers((data ?? []) as Player[])
    setLoading(false)
  }, [teamId])

  useEffect(() => { refetch() }, [refetch])

  async function addPlayer(input: Omit<Player, 'id' | 'created_at'>) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .insert(input as never)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => [...prev, player].sort((a, b) => a.number - b.number))
    return player
  }

  async function updatePlayer(id: string, updates: Partial<Omit<Player, 'id' | 'created_at'>>) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .update(updates as never)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => prev.map(p => p.id === id ? player : p).sort((a, b) => a.number - b.number))
    return player
  }

  async function deletePlayer(id: string) {
    const supabase = createClient()
    const { error } = await supabase.from('players').delete().eq('id', id)
    if (error) throw new Error(error.message)
    setPlayers(prev => prev.filter(p => p.id !== id))
  }

  return { players, loading, error, addPlayer, updatePlayer, deletePlayer, refetch }
}
