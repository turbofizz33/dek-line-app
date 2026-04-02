import { NextRequest, NextResponse } from 'next/server'
import { parseICalData } from '@/lib/ical-parser'

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url')
  if (!url) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
  }

  const fetchUrl = url.replace(/^webcal:\/\//i, 'https://')

  try {
    const res = await fetch(fetchUrl, {
      headers: { 'User-Agent': 'DekLineApp/1.0' },
      next: { revalidate: 300 }, // cache 5 min
    })

    if (!res.ok) {
      return NextResponse.json({ error: `Fetch failed: ${res.status}` }, { status: 502 })
    }

    const text = await res.text()
    const events = parseICalData(text)
    return NextResponse.json(events)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur inconnue'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
