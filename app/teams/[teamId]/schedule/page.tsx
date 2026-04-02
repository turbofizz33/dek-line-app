'use client'

import { useParams } from 'next/navigation'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { useSchedule } from '@/hooks/use-schedule'

const DAY_FR = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam']
const MONTH_FR = ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jul', 'aoû', 'sep', 'oct', 'nov', 'déc']

function fmtTime(d: Date) {
  return d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })
}

export default function SchedulePage() {
  const { teamId } = useParams<{ teamId: string }>()
  const { team } = useTeam(teamId)
  const { calendarUrl, setCalendarUrl, events, loading, error, sync } = useSchedule(teamId)

  const P = team?.primary_color ?? '#132f38'
  const S = team?.secondary_color ?? '#2a7b88'
  const A = team?.accent_color ?? '#7ecfd6'

  const now = new Date()
  const upcoming = events.filter(e => e.start >= now)
  const past = events.filter(e => e.start < now).reverse()

  const inputStyle: React.CSSProperties = {
    background: `${P}cc`,
    border: `1px solid ${S}55`,
    borderRadius: 12,
    padding: '11px 14px',
    color: '#e0f0f3',
    fontSize: 13,
    flex: 1,
    boxSizing: 'border-box',
    fontFamily: 'var(--font-barlow-condensed)',
    outline: 'none',
  }

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
      <AppHeader
        title="Horaire"
        backHref={`/teams/${teamId}`}
        primaryColor={P}
        secondaryColor={S}
        accentColor={A}
      />

      <div style={{ padding: '16px 16px 100px' }}>

        {/* ── URL input ──────────────────────────────────────────────────────── */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 8, display: 'block' }}>
            Lien webcal / iCal
          </label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              style={inputStyle}
              placeholder="webcal://..."
              value={calendarUrl}
              onChange={e => setCalendarUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sync()}
            />
            <button
              onClick={() => sync()}
              disabled={loading}
              style={{
                background: loading ? `${S}66` : `linear-gradient(135deg, ${S}, ${S}bb)`,
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                padding: '11px 16px',
                fontSize: 13,
                fontWeight: 800,
                cursor: loading ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
                textTransform: 'uppercase',
                fontStyle: 'italic',
                fontFamily: 'var(--font-barlow-condensed)',
              }}
            >
              {loading ? '…' : 'Sync'}
            </button>
          </div>
          {error && (
            <div style={{ color: '#f87171', fontSize: 12, marginTop: 6, fontWeight: 700 }}>{error}</div>
          )}
        </div>

        {/* ── Empty state ────────────────────────────────────────────────────── */}
        {events.length === 0 && !loading && (
          <div style={{ color: `${S}55`, padding: '40px 0', textAlign: 'center', fontWeight: 700, fontStyle: 'italic' }}>
            Appuie sur Sync pour charger l&apos;horaire
          </div>
        )}

        {/* ── Prochain match ─────────────────────────────────────────────────── */}
        {upcoming.length > 0 && (
          <div style={{
            background: `linear-gradient(135deg, ${S}33, ${P})`,
            borderRadius: 16,
            padding: 18,
            marginBottom: 20,
            border: `1px solid ${S}44`,
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, background: `radial-gradient(circle, ${A}15 0%, transparent 70%)`, pointerEvents: 'none' }} />
            <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A, marginBottom: 10 }}>
              Prochain match
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, fontStyle: 'italic', marginBottom: 8 }}>
              {upcoming[0].summary}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: upcoming[0].location ? 4 : 0 }}>
              <span style={{ fontSize: 16 }}>📅</span>
              <span style={{ fontSize: 15, fontWeight: 700, color: A }}>
                {DAY_FR[upcoming[0].start.getDay()]} {upcoming[0].start.getDate()} {MONTH_FR[upcoming[0].start.getMonth()]}
              </span>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{fmtTime(upcoming[0].start)}</span>
            </div>
            {upcoming[0].location && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 16 }}>📍</span>
                <span style={{ fontSize: 13, color: `${A}bb` }}>{upcoming[0].location}</span>
              </div>
            )}
          </div>
        )}

        {/* ── À venir ────────────────────────────────────────────────────────── */}
        {upcoming.length > 1 && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 12, opacity: 0.75 }}>
              À venir
            </div>
            {upcoming.slice(1).map((e, i) => (
              <div
                key={i}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: `1px solid ${S}12` }}
              >
                <div style={{ minWidth: 44, textAlign: 'center', flexShrink: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: A, textTransform: 'uppercase' }}>
                    {DAY_FR[e.start.getDay()]}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 900, fontStyle: 'italic', lineHeight: 1 }}>
                    {e.start.getDate()}
                  </div>
                  <div style={{ fontSize: 10, color: `${A}88`, textTransform: 'uppercase' }}>
                    {MONTH_FR[e.start.getMonth()]}
                  </div>
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {e.summary}
                  </div>
                  <div style={{ fontSize: 12, color: `${A}88`, marginTop: 2 }}>
                    {fmtTime(e.start)}{e.location ? ` · ${e.location}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Matchs passés ──────────────────────────────────────────────────── */}
        {past.length > 0 && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 12, opacity: 0.75 }}>
              Matchs passés
            </div>
            {past.map((e, i) => (
              <div
                key={i}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `1px solid ${S}08`, opacity: 0.45 }}
              >
                <div style={{ minWidth: 44, textAlign: 'center', flexShrink: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: `${A}88`, textTransform: 'uppercase' }}>
                    {DAY_FR[e.start.getDay()]} {e.start.getDate()}
                  </div>
                  <div style={{ fontSize: 10, color: `${A}66`, textTransform: 'uppercase' }}>
                    {MONTH_FR[e.start.getMonth()]}
                  </div>
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#e0f0f3aa', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {e.summary}
                  </div>
                  <div style={{ fontSize: 11, color: `${A}44` }}>
                    {fmtTime(e.start)}{e.location ? ` · ${e.location}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
