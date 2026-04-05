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
      .order('trio_number', { ascending: true, nullsFirst: false })
      .order('trio_position', { ascending: true })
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

  async function assignToTrio(playerId: string, trioNumber: number, position: number) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .update({ trio_number: trioNumber, trio_position: position } as never)
      .eq('id', playerId)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => prev.map(p => p.id === playerId ? player : p))
  }

  async function removeFromTrio(playerId: string) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .update({ trio_number: null, trio_position: 0 } as never)
      .eq('id', playerId)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => prev.map(p => p.id === playerId ? player : p))
  }

  async function updatePlayerColor(playerId: string, color: string) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .update({ color } as never)
      .eq('id', playerId)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => prev.map(p => p.id === playerId ? player : p))
  }

  async function updatePlayerRole(playerId: string, role: 'A' | 'D' | 'G') {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .update({ player_role: role } as never)
      .eq('id', playerId)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => prev.map(p => p.id === playerId ? player : p))
  }

  async function toggleSubstitute(playerId: string, isSubstitute: boolean) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('players')
      .update({ is_substitute: isSubstitute } as never)
      .eq('id', playerId)
      .select()
      .single()
    if (error) throw new Error(error.message)
    const player = data as Player
    setPlayers(prev => prev.map(p => p.id === playerId ? player : p))
  }

  async function applyColorToTrio(trioNumber: number, teamId: string, color: string) {
    const supabase = createClient()
    const { error } = await supabase
      .from('players')
      .update({ color } as never)
      .eq('team_id', teamId)
      .eq('trio_number', trioNumber)
    if (error) throw new Error(error.message)
    setPlayers(prev => prev.map(p => p.trio_number === trioNumber ? { ...p, color } : p))
  }

  return {
    players, loading, error,
    addPlayer, updatePlayer, deletePlayer, refetch,
    assignToTrio, removeFromTrio, updatePlayerColor, updatePlayerRole, applyColorToTrio, toggleSubstitute,
  }
}
