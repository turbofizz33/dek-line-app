'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PlayerForm } from '@/components/players/player-form'
import { useTeam } from '@/hooks/use-team'
import { usePlayers } from '@/hooks/use-players'
import type { Player } from '@/lib/types'

export default function EditPlayerPage() {
  const { teamId, playerId } = useParams<{ teamId: string; playerId: string }>()
  const router = useRouter()
  const { team, loading: teamLoading } = useTeam(teamId)
  const { updatePlayer } = usePlayers(teamId)

  const [player, setPlayer] = useState<Player | null>(null)
  const [playerLoading, setPlayerLoading] = useState(true)

  useEffect(() => {
    async function fetchPlayer() {
      const supabase = createClient()
      const { data } = await supabase.from('players').select('*').eq('id', playerId).single()
      setPlayer(data)
      setPlayerLoading(false)
    }
    fetchPlayer()
  }, [playerId])

  if (teamLoading || playerLoading || !team || !player) {
    return (
      <div style={{ minHeight: '100vh', background: '#070d10', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2a7b88', fontFamily: 'var(--font-barlow-condensed)', fontSize: 18, fontStyle: 'italic', fontWeight: 700 }}>
        {teamLoading || playerLoading ? 'Chargement…' : 'Joueur introuvable.'}
      </div>
    )
  }

  return (
    <PlayerForm
      team={team}
      mode="edit"
      initialValues={{
        name: player.name,
        number: String(player.number),
        color: player.color,
        player_role: player.player_role,
        is_substitute: player.is_substitute,
      }}
      onSubmit={async values => {
        await updatePlayer(playerId, values)
        router.push(`/teams/${teamId}`)
      }}
    />
  )
}
