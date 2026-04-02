'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ScheduleEvent } from '@/lib/types'

export function useSchedule(teamId: string) {
  const [calendarUrl, setCalendarUrlState] = useState<string>('')
  const [events, setEvents] = useState<ScheduleEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load saved URL from Supabase on mount
  useEffect(() => {
    async function loadUrl() {
      const supabase = createClient()
      const { data } = await supabase
        .from('teams')
        .select('calendar_url')
        .eq('id', teamId)
        .single()
      if (data?.calendar_url) setCalendarUrlState(data.calendar_url)
    }
    loadUrl()
  }, [teamId])

  async function setCalendarUrl(url: string) {
    setCalendarUrlState(url)
    const supabase = createClient()
    await supabase
      .from('teams')
      .update({ calendar_url: url } as never)
      .eq('id', teamId)
  }

  const sync = useCallback(async (url?: string) => {
    const target = url ?? calendarUrl
    if (!target.trim()) { setError('Entrez un lien webcal'); return }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/proxy-ical?url=${encodeURIComponent(target.trim())}`)
      const json = await res.json()
      if (!res.ok) { setError(json.error ?? 'Erreur inconnue'); return }
      const parsed: ScheduleEvent[] = json.map((e: { start: string; end: string | null; summary: string; location: string; description: string }) => ({
        ...e,
        start: new Date(e.start),
        end: e.end ? new Date(e.end) : null,
      }))
      setEvents(parsed)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }, [calendarUrl])

  return { calendarUrl, setCalendarUrl, events, loading, error, sync }
}
