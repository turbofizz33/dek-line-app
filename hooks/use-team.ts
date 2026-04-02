'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Team } from '@/lib/types'

export function useTeam(id: string) {
  const [team, setTeam] = useState<Team | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .eq('id', id)
      .single()

    if (error) setError(error.message)
    else setTeam(data as Team)
    setLoading(false)
  }, [id])

  useEffect(() => { refetch() }, [refetch])

  return { team, loading, error, refetch }
}
