'use client'

import { useParams, useRouter } from 'next/navigation'
import { PlayerForm } from '@/components/players/player-form'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'

export default function NewPlayerPage() {
  const { teamId } = useParams<{ teamId: string }>()
  const router = useRouter()
  const { team, loading } = useTeam(teamId)
  const { addPlayer } = usePlayers(teamId)

  if (loading || !team) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        {loading ? 'Chargement…' : 'Équipe introuvable.'}
      </div>
    )
  }

  return (
    <PlayerForm
      team={team}
      mode="add"
      onSubmit={async values => {
        await addPlayer(values)
        router.push(`/teams/${teamId}`)
      }}
    />
  )
}
