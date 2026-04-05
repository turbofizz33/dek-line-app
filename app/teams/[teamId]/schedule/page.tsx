'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { Plus, Pencil, Trash2, X, Check, Download } from 'lucide-react'
import { AppHeader } from '@/components/layout/app-header'
import { useTeam } from '@/hooks/use-team'
import { useMatches } from '@/hooks/use-matches'
import { useSchedule } from '@/hooks/use-schedule'
import type { Match, ICalEvent } from '@/lib/types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DAY_FR = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam']
const MONTH_FR = ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jul', 'aoû', 'sep', 'oct', 'nov', 'déc']

function fmtTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  return `${DAY_FR[d.getDay()]} ${d.getDate()} ${MONTH_FR[d.getMonth()]}`
}

// Combine date string (YYYY-MM-DD) + time string (HH:MM) → ISO
function combineToISO(date: string, time: string): string {
  if (!date || !time) return ''
  return new Date(`${date}T${time}:00`).toISOString()
}

const pad = (n: number) => String(n).padStart(2, '0')

// ISO → { date: 'YYYY-MM-DD', time: 'HH:MM' }
function isoToParts(iso: string): { date: string; time: string } {
  if (!iso) return { date: '', time: '' }
  const d = new Date(iso)
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

// ─── Form dialog ──────────────────────────────────────────────────────────────

interface MatchForm {
  opponent: string
  date: string   // YYYY-MM-DD
  time: string   // HH:MM
  location: string
  notes: string
}

const emptyForm: MatchForm = { opponent: '', date: '', time: '', location: '', notes: '' }

function matchToForm(m: Match): MatchForm {
  const parts = isoToParts(m.date)
  return {
    opponent: m.opponent ?? '',
    date: parts.date,
    time: parts.time,
    location: m.location ?? '',
    notes: m.notes ?? '',
  }
}

interface FormDialogProps {
  title: string
  form: MatchForm
  saving: boolean
  P: string; S: string; A: string
  onChange: (f: MatchForm) => void
  onSave: () => void
  onClose: () => void
  onDelete?: () => void
}

function FormDialog({ title, form, saving, P, S, A, onChange, onSave, onClose, onDelete }: FormDialogProps) {
  const inputStyle: React.CSSProperties = {
    background: `${P}cc`, border: `1px solid ${S}44`, borderRadius: 10,
    padding: '11px 13px', color: '#e0f0f3', fontSize: 14, width: '100%',
    boxSizing: 'border-box', fontFamily: 'var(--font-barlow-condensed)', outline: 'none',
  }
  const labelStyle: React.CSSProperties = {
    fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px',
    color: A, marginBottom: 6, display: 'block',
  }
  const set = (key: keyof MatchForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    onChange({ ...form, [key]: e.target.value })

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'flex-end', background: 'rgba(0,0,0,0.65)' }}>
      <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', background: '#0e1c22', borderRadius: '20px 20px 0 0', padding: '20px 16px 36px', maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ fontSize: 17, fontWeight: 900, fontStyle: 'italic', color: '#e0f0f3' }}>{title}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: `${S}88`, padding: 4, display: 'flex' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Adversaire *</label>
            <input style={inputStyle} placeholder="Ex: Les Dragons" value={form.opponent} onChange={set('opponent')} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1.4 }}>
              <label style={labelStyle}>Date *</label>
              <input type="date" style={inputStyle} value={form.date} onChange={set('date')} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Heure *</label>
              <input type="time" step="300" style={inputStyle} value={form.time} onChange={set('time')} />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Surface</label>
            <input style={inputStyle} placeholder="Ex: Surface A" value={form.location} onChange={set('location')} />
          </div>
          <div>
            <label style={labelStyle}>Notes</label>
            <textarea
              style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }}
              placeholder="Notes optionnelles…"
              value={form.notes}
              onChange={set('notes')}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
          {onDelete && (
            <button onClick={onDelete} style={{ width: 44, height: 44, borderRadius: 10, background: '#dc262622', border: '1px solid #dc262644', color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Trash2 size={17} />
            </button>
          )}
          <button
            onClick={onSave}
            disabled={saving || !form.opponent.trim() || !form.date || !form.time}
            style={{
              flex: 1, padding: '13px', borderRadius: 12, border: 'none',
              background: form.opponent.trim() && form.date && form.time ? `linear-gradient(135deg, ${S}, ${S}bb)` : `${S}33`,
              color: '#fff', fontSize: 15, fontWeight: 800, cursor: form.opponent.trim() && form.date && form.time ? 'pointer' : 'not-allowed',
              textTransform: 'uppercase', fontStyle: 'italic', letterSpacing: '0.6px',
              fontFamily: 'var(--font-barlow-condensed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <Check size={17} />
            {saving ? 'Sauvegarde…' : 'Sauvegarder'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Import webcal ────────────────────────────────────────────────────────────

function extractOpponent(summary: string, teamName: string): string {
  const separators = [' vs ', ' VS ', ' vs. ', ' @ ', ' contre ']
  for (const sep of separators) {
    if (summary.includes(sep)) {
      const parts = summary.split(sep)
      return parts.find(p => !p.toLowerCase().includes(teamName.toLowerCase()))?.trim() || summary
    }
  }
  return summary
}

interface ICalEventWithFlag extends ICalEvent { already_imported: boolean }

function ImportWebcalModal({ teamId, teamName, initialUrl, P, S, A, onImport, onClose }: {
  teamId: string; teamName: string; initialUrl: string; P: string; S: string; A: string
  onImport: (events: ICalEventWithFlag[]) => Promise<void>; onClose: () => void
}) {
  const [url, setUrl] = useState(initialUrl)
  const [events, setEvents] = useState<ICalEventWithFlag[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fetched, setFetched] = useState(false)

  async function fetchEvents() {
    if (!url.trim()) { setError('Entre un lien webcal'); return }
    setLoading(true); setError(null)
    try {
      // Save URL to team first
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      await supabase.from('teams').update({ calendar_url: url.trim() } as never).eq('id', teamId)

      const res = await fetch(`/api/ical/parse?teamId=${teamId}&url=${encodeURIComponent(url.trim())}`)
      const json = await res.json()
      if (!res.ok) { setError(json.error ?? 'Erreur inconnue'); return }
      const data = json as ICalEventWithFlag[]
      setEvents(data)
      const now = new Date().toISOString()
      setSelected(new Set(data.filter(e => !e.already_imported && e.dtstart >= now).map(e => e.uid)))
      setFetched(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }

  function toggleAll(val: boolean) {
    setSelected(val ? new Set(events.filter(e => !e.already_imported).map(e => e.uid)) : new Set())
  }

  function toggle(uid: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(uid) ? next.delete(uid) : next.add(uid)
      return next
    })
  }

  async function handleImport() {
    const toImport = events.filter(e => selected.has(e.uid))
    if (!toImport.length) return
    setImporting(true)
    try {
      await onImport(toImport)
      onClose()
    } finally {
      setImporting(false)
    }
  }

  const importable = events.filter(e => !e.already_imported)

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'flex-end', background: 'rgba(0,0,0,0.65)' }}>
      <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', background: '#0e1c22', borderRadius: '20px 20px 0 0', padding: '20px 16px 36px', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexShrink: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 900, fontStyle: 'italic', color: '#e0f0f3' }}>Import webcal</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: `${S}88`, padding: 4, display: 'flex' }}>
            <X size={20} />
          </button>
        </div>

        {!fetched ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.5px', color: A, marginBottom: 6, display: 'block' }}>
                Lien webcal / iCal
              </label>
              <input
                style={{ background: `${P}cc`, border: `1px solid ${S}44`, borderRadius: 10, padding: '11px 13px', color: '#e0f0f3', fontSize: 13, width: '100%', boxSizing: 'border-box', fontFamily: 'var(--font-barlow-condensed)', outline: 'none' }}
                placeholder="webcal://..."
                value={url}
                onChange={e => setUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchEvents()}
              />
            </div>
            {error && <div style={{ color: '#f87171', fontSize: 13, fontWeight: 700 }}>{error}</div>}
            <button
              onClick={fetchEvents}
              disabled={loading || !url.trim()}
              style={{ padding: '13px', borderRadius: 12, border: 'none', background: url.trim() ? `linear-gradient(135deg, ${S}, ${S}bb)` : `${S}33`, color: '#fff', fontSize: 15, fontWeight: 800, cursor: url.trim() ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-barlow-condensed)', textTransform: 'uppercase', fontStyle: 'italic' }}
            >
              {loading ? 'Chargement…' : 'Charger le calendrier'}
            </button>
          </div>
        ) : (
          <>
            {/* Contrôles */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexShrink: 0 }}>
              <button onClick={() => toggleAll(true)} style={{ flex: 1, padding: '8px', borderRadius: 10, background: `${S}22`, border: 'none', color: A, fontSize: 12, fontWeight: 800, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}>
                Tout cocher
              </button>
              <button onClick={() => toggleAll(false)} style={{ flex: 1, padding: '8px', borderRadius: 10, background: `${S}22`, border: 'none', color: A, fontSize: 12, fontWeight: 800, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}>
                Tout décocher
              </button>
            </div>

            {/* Liste */}
            <div style={{ flex: 1, overflowY: 'auto', marginBottom: 14 }}>
              {events.length === 0 && (
                <div style={{ color: `${S}55`, textAlign: 'center', padding: '30px 0', fontStyle: 'italic' }}>Aucun événement trouvé</div>
              )}
              {events.map(e => {
                const d = new Date(e.dtstart)
                const isImported = e.already_imported
                const isSelected = selected.has(e.uid)
                const opponent = extractOpponent(e.summary, teamName)
                return (
                  <div
                    key={e.uid}
                    onClick={() => !isImported && toggle(e.uid)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 8px', borderRadius: 10, marginBottom: 4,
                      background: isSelected ? `${S}22` : 'transparent',
                      opacity: isImported ? 0.4 : 1,
                      cursor: isImported ? 'default' : 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 18, color: isImported ? `${S}55` : isSelected ? A : `${S}88`, flexShrink: 0 }}>
                      {isImported ? '✓' : isSelected ? '☑' : '☐'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: isImported ? `#e0f0f388` : '#e0f0f3', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                        vs {opponent}
                        {isImported && <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 800, color: `${A}66`, textTransform: 'uppercase', letterSpacing: '1px' }}>Déjà importé</span>}
                      </div>
                      <div style={{ fontSize: 11, color: `${A}88`, marginTop: 2 }}>
                        {DAY_FR[d.getDay()]} {d.getDate()} {MONTH_FR[d.getMonth()]} · {d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
                        {e.location ? ` · ${e.location}` : ''}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Bouton importer */}
            <button
              onClick={handleImport}
              disabled={importing || selected.size === 0}
              style={{
                width: '100%', padding: '13px', borderRadius: 12, border: 'none', flexShrink: 0,
                background: selected.size > 0 ? `linear-gradient(135deg, ${S}, ${S}bb)` : `${S}33`,
                color: '#fff', fontSize: 15, fontWeight: 800,
                cursor: selected.size > 0 ? 'pointer' : 'not-allowed',
                textTransform: 'uppercase', fontStyle: 'italic', letterSpacing: '0.6px',
                fontFamily: 'var(--font-barlow-condensed)',
              }}
            >
              {importing ? 'Import en cours…' : `Importer ${selected.size > 0 ? `(${selected.size})` : ''}`}
            </button>
            {importable.length === 0 && events.length > 0 && (
              <div style={{ textAlign: 'center', fontSize: 12, color: `${A}55`, marginTop: 10 }}>Tous les événements sont déjà importés</div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ─── Match row ────────────────────────────────────────────────────────────────

function MatchRow({ match, isNext, P, S, A, onEdit }: {
  match: Match; isNext: boolean; P: string; S: string; A: string; onEdit: () => void
}) {
  const isPast = new Date(match.date) < new Date()

  if (isNext) {
    return (
      <div style={{
        background: `linear-gradient(135deg, ${S}33, ${P})`, borderRadius: 16, padding: 18, marginBottom: 20,
        border: `1px solid ${S}44`, position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, background: `radial-gradient(circle, ${A}15 0%, transparent 70%)`, pointerEvents: 'none' }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: A, marginBottom: 10 }}>
            Prochain match
          </div>
          <button onClick={onEdit} style={{ background: `${S}22`, border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: A, display: 'flex' }}>
            <Pencil size={14} />
          </button>
        </div>
        <div style={{ fontSize: 20, fontWeight: 900, fontStyle: 'italic', marginBottom: 8 }}>vs {match.opponent}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: match.location ? 4 : 0 }}>
          <span style={{ fontSize: 16 }}>📅</span>
          <span style={{ fontSize: 15, fontWeight: 700, color: A }}>{fmtDate(match.date)}</span>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{fmtTime(match.date)}</span>
        </div>
        {match.location && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16 }}>📍</span>
            <span style={{ fontSize: 13, color: `${A}bb` }}>{match.location}</span>
          </div>
        )}
        {match.notes && (
          <div style={{ marginTop: 8, fontSize: 12, color: `${A}88`, fontStyle: 'italic' }}>{match.notes}</div>
        )}
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0',
      borderBottom: `1px solid ${S}12`, opacity: isPast ? 0.45 : 1,
    }}>
      <div style={{ minWidth: 44, textAlign: 'center', flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: A, textTransform: 'uppercase' }}>
          {DAY_FR[new Date(match.date).getDay()]}
        </div>
        <div style={{ fontSize: 24, fontWeight: 900, fontStyle: 'italic', lineHeight: 1 }}>
          {new Date(match.date).getDate()}
        </div>
        <div style={{ fontSize: 10, color: `${A}88`, textTransform: 'uppercase' }}>
          {MONTH_FR[new Date(match.date).getMonth()]}
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          vs {match.opponent}
        </div>
        <div style={{ fontSize: 12, color: `${A}88`, marginTop: 2 }}>
          {fmtTime(match.date)}{match.location ? ` · ${match.location}` : ''}
        </div>
        {match.status === 'finished' && (
          <div style={{ fontSize: 11, fontWeight: 800, color: `${A}55`, marginTop: 2 }}>
            {match.score_us} – {match.score_them}
          </div>
        )}
      </div>
      <button onClick={onEdit} style={{ background: 'none', border: 'none', cursor: 'pointer', color: `${S}66`, padding: '6px 8px', display: 'flex' }}>
        <Pencil size={15} />
      </button>
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function SchedulePage() {
  const { teamId } = useParams<{ teamId: string }>()
  const { team } = useTeam(teamId)
  const { matches, loading, addMatch, updateMatch, deleteMatch, importFromIcal } = useMatches(teamId)
  const { calendarUrl } = useSchedule(teamId)

  const [showAdd, setShowAdd] = useState(false)
  const [addForm, setAddForm] = useState<MatchForm>(emptyForm)
  const [addSaving, setAddSaving] = useState(false)

  const [editTarget, setEditTarget] = useState<Match | null>(null)
  const [editForm, setEditForm] = useState<MatchForm>(emptyForm)
  const [editSaving, setEditSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const [showImport, setShowImport] = useState(false)

  const P = team?.primary_color ?? '#132f38'
  const S = team?.secondary_color ?? '#2a7b88'
  const A = team?.accent_color ?? '#7ecfd6'

  const now = new Date()
  const upcoming = matches.filter(m => new Date(m.date) >= now && m.status !== 'finished')
  const past = matches.filter(m => new Date(m.date) < now || m.status === 'finished').reverse()

  function openEdit(m: Match) {
    setEditTarget(m)
    setEditForm(matchToForm(m))
    setConfirmDelete(false)
  }

  function closeEdit() {
    setEditTarget(null)
    setConfirmDelete(false)
  }

  async function handleAdd() {
    if (!addForm.opponent.trim() || !addForm.date || !addForm.time) return
    setAddSaving(true)
    try {
      await addMatch({
        opponent: addForm.opponent.trim(),
        date: combineToISO(addForm.date, addForm.time),
        location: addForm.location.trim() || undefined,
        notes: addForm.notes.trim() || undefined,
        source: 'manual',
      })
      setShowAdd(false)
      setAddForm(emptyForm)
    } finally {
      setAddSaving(false)
    }
  }

  async function handleEdit() {
    if (!editTarget || !editForm.opponent.trim() || !editForm.date || !editForm.time) return
    setEditSaving(true)
    try {
      await updateMatch(editTarget.id, {
        opponent: editForm.opponent.trim(),
        date: combineToISO(editForm.date, editForm.time),
        location: editForm.location.trim() || undefined,
        notes: editForm.notes.trim() || undefined,
      })
      closeEdit()
    } finally {
      setEditSaving(false)
    }
  }

  async function handleDelete() {
    if (!editTarget) return
    await deleteMatch(editTarget.id)
    closeEdit()
  }

  async function handleIcalImport(events: ICalEventWithFlag[]) {
    await importFromIcal(events.map(e => ({
      opponent: extractOpponent(e.summary, team?.name ?? ''),
      date: e.dtstart,
      end_date: e.dtend,
      location: e.location || undefined,
      notes: e.description || undefined,
      ical_uid: e.uid,
    })))
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        Chargement…
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(170deg, ${P} 0%, #070d10 100%)`, color: '#e0f0f3', fontFamily: 'var(--font-barlow-condensed)' }}>
      <AppHeader
        title="Horaire"
        backHref={`/teams/${teamId}`}
        primaryColor={P} secondaryColor={S} accentColor={A}
        right={
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => setShowImport(true)}
              style={{ background: `${S}33`, border: 'none', borderRadius: 8, padding: '8px 10px', cursor: 'pointer', color: A, display: 'flex', alignItems: 'center' }}
              title="Importer depuis webcal"
            >
              <Download size={17} strokeWidth={2.5} />
            </button>
            <button
              onClick={() => { setAddForm(emptyForm); setShowAdd(true) }}
              style={{ background: `${S}33`, border: 'none', borderRadius: 8, padding: '8px 10px', cursor: 'pointer', color: A, display: 'flex', alignItems: 'center' }}
            >
              <Plus size={18} strokeWidth={2.5} />
            </button>
          </div>
        }
      />

      <div style={{ padding: '16px 16px 100px' }}>

        {/* Prochain match */}
        {upcoming.length > 0 && (
          <MatchRow match={upcoming[0]} isNext P={P} S={S} A={A} onEdit={() => openEdit(upcoming[0])} />
        )}

        {/* À venir */}
        {upcoming.length > 1 && (
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 12, opacity: 0.75 }}>
              À venir
            </div>
            {upcoming.slice(1).map(m => (
              <MatchRow key={m.id} match={m} isNext={false} P={P} S={S} A={A} onEdit={() => openEdit(m)} />
            ))}
          </div>
        )}

        {/* Matchs passés */}
        {past.length > 0 && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2.5px', color: A, marginBottom: 12, opacity: 0.75 }}>
              Matchs passés
            </div>
            {past.map(m => (
              <MatchRow key={m.id} match={m} isNext={false} P={P} S={S} A={A} onEdit={() => openEdit(m)} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {matches.length === 0 && (
          <div style={{ color: `${S}55`, padding: '60px 0', textAlign: 'center', fontWeight: 700, fontStyle: 'italic' }}>
            Aucun match planifié.<br />
            <span style={{ fontSize: 13, opacity: 0.7 }}>Appuie sur + pour en ajouter un.</span>
          </div>
        )}
      </div>

      {/* Dialog — Ajouter */}
      {showAdd && (
        <FormDialog
          title="Nouveau match"
          form={addForm} saving={addSaving}
          P={P} S={S} A={A}
          onChange={setAddForm}
          onSave={handleAdd}
          onClose={() => setShowAdd(false)}
        />
      )}

      {/* Dialog — Modifier */}
      {editTarget && !confirmDelete && (
        <FormDialog
          title={`Modifier · ${editTarget.opponent}`}
          form={editForm} saving={editSaving}
          P={P} S={S} A={A}
          onChange={setEditForm}
          onSave={handleEdit}
          onClose={closeEdit}
          onDelete={() => setConfirmDelete(true)}
        />
      )}

      {/* Modal import webcal */}
      {showImport && (
        <ImportWebcalModal
          teamId={teamId}
          teamName={team?.name ?? ''}
          initialUrl={calendarUrl}
          P={P} S={S} A={A}
          onImport={handleIcalImport}
          onClose={() => setShowImport(false)}
        />
      )}

      {/* Confirmation suppression */}
      {confirmDelete && editTarget && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.75)', padding: 24 }}>
          <div style={{ background: '#0e1c22', borderRadius: 20, padding: 24, width: '100%', maxWidth: 360 }}>
            <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 10 }}>Supprimer ce match ?</div>
            <div style={{ fontSize: 13, color: `${A}88`, marginBottom: 24 }}>
              vs {editTarget.opponent} · {fmtDate(editTarget.date)}<br />
              Cette action supprime aussi le lineup et les stats du match.
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setConfirmDelete(false)} style={{ flex: 1, padding: '12px', borderRadius: 12, background: `${S}22`, border: 'none', color: '#e0f0f3', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}>
                Annuler
              </button>
              <button onClick={handleDelete} style={{ flex: 1, padding: '12px', borderRadius: 12, background: 'linear-gradient(135deg, #dc2626, #991b1b)', border: 'none', color: '#fff', fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'var(--font-barlow-condensed)' }}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
