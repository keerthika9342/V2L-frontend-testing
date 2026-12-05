import { useState } from 'react'
import { Alert, Box, Button, Card, CardContent, Chip, LinearProgress, Stack, Typography } from '@mui/material'
import toast from 'react-hot-toast'
import { completeTeamRegistration } from '../../api/games'
import type { TeamItem } from '../../api/games'

// A team is "registered" only after all 15 members (11 Players + 4 Substitutes) are added AND the leader
// has submitted the registration. Until then it is INCOMPLETE and the leader sees "Continue Registration".
export const isIncomplete = (team?: Pick<TeamItem, 'registration_status' | 'is_registered'> | null) =>
  !!team && (team.registration_status === 'incomplete' || team.is_registered === false)

export const REG_PLAYERS = 11
export const REG_SUBS = 4

export function RegistrationChip({ team, onDark = false }: { team: TeamItem; onDark?: boolean }) {
  if (!isIncomplete(team)) return null
  return (
    <Chip
      size="small" label="Incomplete" color="warning"
      sx={onDark ? { fontWeight: 800, bgcolor: '#f59e0b', color: '#fff' } : { fontWeight: 800 }}
    />
  )
}

interface Props {
  team: TeamItem
  isLeader: boolean
  playersAdded: number          // accepted + pending invites (a slot is used the moment an invite is sent)
  subsAdded: number
  onAddMembers: () => void
  onRegistered: (team: TeamItem) => void
}

export function RegistrationBanner({ team, isLeader, playersAdded, subsAdded, onAddMembers, onRegistered }: Props) {
  const [busy, setBusy] = useState(false)
  if (!isIncomplete(team)) return null

  const p = Math.min(playersAdded, REG_PLAYERS)
  const s = Math.min(subsAdded, REG_SUBS)
  const total = p + s
  const need = REG_PLAYERS + REG_SUBS
  const complete = p >= REG_PLAYERS && s >= REG_SUBS
  const pct = Math.round((total / need) * 100)

  const submit = async () => {
    setBusy(true)
    try {
      const updated = await completeTeamRegistration(team.id)
      toast.success('Team registered successfully.')
      onRegistered(updated)
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } }
      toast.error(err?.response?.data?.detail || 'Could not submit the registration.')
    } finally {
      setBusy(false)
    }
  }

  if (!isLeader) {
    return <Alert severity="warning">This team has not completed its registration yet.</Alert>
  }

  return (
    <Card sx={{ borderRadius: 3, border: '1.5px solid #f59e0b88', bgcolor: '#fffbeb', boxShadow: '0 8px 20px rgba(245,158,11,0.12)' }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#92400e' }}>Registration incomplete</Typography>
          <Chip size="small" label="Not registered yet" color="warning" />
        </Stack>
        <Typography variant="body2" sx={{ color: '#78350f', mb: 1.5 }}>
          {complete
            ? 'All 15 members are added. Submit the registration to finish - your team is not registered until you do.'
            : `Add ${REG_PLAYERS - p} more player(s) and ${REG_SUBS - s} more substitute(s), then submit. Your progress is saved - you can leave and continue later.`}
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.5, sm: 3 }} sx={{ mb: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>Players {p}/{REG_PLAYERS}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>Substitutes {s}/{REG_SUBS}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>Total {total}/{need}</Typography>
        </Stack>
        <LinearProgress variant="determinate" value={pct}
          sx={{ height: 8, borderRadius: 5, bgcolor: '#fde68a', '& .MuiLinearProgress-bar': { bgcolor: complete ? '#16a34a' : '#f59e0b', borderRadius: 5 } }} />
        <Box sx={{ mt: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            {!complete && <Button variant="contained" onClick={onAddMembers}>Continue Registration - Add Members</Button>}
            <Button variant={complete ? 'contained' : 'outlined'} color={complete ? 'success' : 'inherit'} disabled={!complete || busy} onClick={submit}>
              {busy ? 'Submitting...' : 'Submit Registration'}
            </Button>
          </Stack>
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#78350f' }}>
            Team Manager and Sponsors are optional and are not needed to submit.
          </Typography>
        </Box>
      </CardContent>
    </Card>
  )
}
