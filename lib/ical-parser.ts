import type { ScheduleEvent, ICalEvent } from './types'

// Extrait la valeur et le TZID d'une ligne DTSTART/DTEND
// Gère les 3 formats :
//   DTSTART:20250712T183000          (floating)
//   DTSTART:20250712T183000Z         (UTC)
//   DTSTART;TZID=America/Toronto:20250712T183000  (timezone explicite)
function getDtValue(block: string, key: string): { value: string; tzid?: string } {
  const re = new RegExp(`^${key}(?:;TZID=([^:;]+))?[^:]*:(.+)`, 'm')
  const m = block.match(re)
  if (!m) return { value: '' }
  return { value: m[2].trim(), tzid: m[1] || undefined }
}

function parseICalDate(rawValue: string, _tzid?: string): Date | null {
  if (!rawValue) return null

  const isUTC = rawValue.endsWith('Z')

  if (isUTC) {
    // UTC — reformater en ISO avec Z
    const m = rawValue.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/)
    if (!m) return null
    return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`)
  }

  // Floating ou TZID — traiter comme heure locale (pas de Z)
  // Pour TZID=America/Toronto : correct si le navigateur est en heure Est
  // Sur Vercel (UTC) : les dates sont stockées telles quelles et affichées
  // en heure locale du navigateur via toLocaleTimeString
  const m = rawValue.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/)
  if (!m) return null
  return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`)
}

export function parseICalData(icsText: string): ScheduleEvent[] {
  const events: ScheduleEvent[] = []
  const blocks = icsText.split('BEGIN:VEVENT')
  blocks.shift()

  for (const block of blocks) {
    const get = (key: string): string => {
      const re = new RegExp(`^${key}[^:]*:(.+)`, 'm')
      const m = block.match(re)
      return m ? m[1].trim() : ''
    }

    const dtStartRaw = getDtValue(block, 'DTSTART')
    const dtEndRaw = getDtValue(block, 'DTEND')
    const summary = get('SUMMARY')
    const location = get('LOCATION').replace(/\\,/g, ',').replace(/\\n/g, ' ')
    const description = get('DESCRIPTION').replace(/\\n/g, ' ')

    const start = parseICalDate(dtStartRaw.value, dtStartRaw.tzid)
    if (start && summary) {
      events.push({
        start,
        end: parseICalDate(dtEndRaw.value, dtEndRaw.tzid),
        summary,
        location,
        description,
      })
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
      const re = new RegExp(`^${key}[^:]*:(.+)`, 'm')
      const m = block.match(re)
      return m ? m[1].trim() : ''
    }

    const uid = get('UID')
    const dtStartRaw = getDtValue(block, 'DTSTART')
    const dtEndRaw = getDtValue(block, 'DTEND')
    const summary = get('SUMMARY')
    const location = get('LOCATION').replace(/\\,/g, ',').replace(/\\n/g, ' ')
    const description = get('DESCRIPTION').replace(/\\n/g, ' ')

    const start = parseICalDate(dtStartRaw.value, dtStartRaw.tzid)
    if (start && summary) {
      events.push({
        uid: uid || `${summary}-${dtStartRaw.value}`,
        summary,
        dtstart: start.toISOString(),
        dtend: parseICalDate(dtEndRaw.value, dtEndRaw.tzid)?.toISOString() ?? null,
        location,
        description,
      })
    }
  }

  return events.sort((a, b) => a.dtstart.localeCompare(b.dtstart))
}
