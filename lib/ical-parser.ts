import type { ScheduleEvent, ICalEvent } from './types'

function parseICalDate(s: string): Date | null {
  if (!s) return null
  const clean = s.replace(/[^0-9T]/g, '')
  const y = clean.substring(0, 4)
  const mo = clean.substring(4, 6)
  const d = clean.substring(6, 8)
  const h = clean.substring(9, 11) || '00'
  const mi = clean.substring(11, 13) || '00'
  return new Date(`${y}-${mo}-${d}T${h}:${mi}:00`)
}

export function parseICalData(icsText: string): ScheduleEvent[] {
  const events: ScheduleEvent[] = []
  const blocks = icsText.split('BEGIN:VEVENT')
  blocks.shift()

  for (const block of blocks) {
    const get = (key: string): string => {
      const re = new RegExp(`${key}[^:]*:(.+)`, 'm')
      const m = block.match(re)
      return m ? m[1].trim() : ''
    }

    const dtStart = get('DTSTART')
    const dtEnd = get('DTEND')
    const summary = get('SUMMARY')
    const location = get('LOCATION').replace(/\\,/g, ',').replace(/\\n/g, ' ')
    const description = get('DESCRIPTION').replace(/\\n/g, ' ')

    const start = parseICalDate(dtStart)
    if (start && summary) {
      events.push({ start, end: parseICalDate(dtEnd), summary, location, description })
    }
  }

  return events.sort((a, b) => a.start.getTime() - b.start.getTime())
}

export function parseICalEvents(icsText: string): ICalEvent[] {
  const events: ICalEvent[] = []
  const blocks = icsText.split('BEGIN:VEVENT')
  blocks.shift()

  for (const block of blocks) {
    const get = (key: string): string => {
      const re = new RegExp(`${key}[^:]*:(.+)`, 'm')
      const m = block.match(re)
      return m ? m[1].trim() : ''
    }

    const uid = get('UID')
    const dtStart = get('DTSTART')
    const dtEnd = get('DTEND')
    const summary = get('SUMMARY')
    const location = get('LOCATION').replace(/\\,/g, ',').replace(/\\n/g, ' ')
    const description = get('DESCRIPTION').replace(/\\n/g, ' ')

    const start = parseICalDate(dtStart)
    if (start && summary) {
      events.push({
        uid: uid || `${summary}-${dtStart}`,
        summary,
        dtstart: start.toISOString(),
        dtend: parseICalDate(dtEnd)?.toISOString() ?? null,
        location,
        description,
      })
    }
  }

  return events.sort((a, b) => a.dtstart.localeCompare(b.dtstart))
}
