import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parseICalEvents } from '@/lib/ical-parser'

export async function GET(req: NextRequest) {
  const teamId = req.nextUrl.searchParams.get('teamId')
  const urlParam = req.nextUrl.searchParams.get('url')
  if (!teamId) return NextResponse.json({ error: 'Missing teamId' }, { status: 400 })

  let calendarUrl = urlParam

  if (!calendarUrl) {
    const supabase = await createClient()
    const { data: team } = await supabase
      .from('teams')
      .select('calendar_url')
      .eq('id', teamId)
      .single()

    if (!team?.calendar_url) {
      return NextResponse.json({ error: 'Aucun lien webcal configuré pour cette équipe' }, { status: 404 })
    }
    calendarUrl = team.calendar_url
  }

  const supabase = await createClient()
  const fetchUrl = calendarUrl!.replace(/^webcal:\/\//i, 'https://')

  try {
    const res = await fetch(fetchUrl, {
      headers: { 'User-Agent': 'DekLineApp/1.0' },
      next: { revalidate: 300 },
    })
    if (!res.ok) return NextResponse.json({ error: `Fetch failed: ${res.status}` }, { status: 502 })

    const text = await res.text()
    const events = parseICalEvents(text)

    // Fetch already-imported UIDs for this team
    const { data: existing } = await supabase
      .from('matches')
      .select('ical_uid')
      .eq('team_id', teamId)
      .not('ical_uid', 'is', null)

    const importedUids = new Set((existing ?? []).map((m: { ical_uid: string }) => m.ical_uid))

    const result = events.map(e => ({ ...e, already_imported: importedUids.has(e.uid) }))
    return NextResponse.json(result)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur inconnue'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
