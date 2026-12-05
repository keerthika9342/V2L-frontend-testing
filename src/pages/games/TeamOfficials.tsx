import React from 'react'
import { Avatar, Box, Chip, Divider, Stack, Typography } from '@mui/material'
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined'
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined'
import type { TeamItem, TeamMemberItem } from '../../api/games'

// Who officiates / scores for a team: every squad has exactly one Umpire and
// one Score Card Mentor, chosen when the team was built. Shown wherever a team
// appears in a match so everyone can see who the officials are.

const accepted = (team?: TeamItem | null): TeamMemberItem[] =>
  (team?.members ?? []).filter(m => m.status === 'accepted')

export const officialsOf = (team?: TeamItem | null) => {
  const ms = accepted(team)
  return {
    umpire: ms.find(m => m.member_type === 'umpire') ?? null,
    mentor: ms.find(m => m.member_type === 'mentor') ?? null,
    players: ms.filter(m => m.member_type === 'player'),
    subs: ms.filter(m => m.member_type === 'substitute'),
  }
}

// Two short lines under a team name on a match card.
export const OfficialsLine: React.FC<{ team?: TeamItem | null }> = ({ team }) => {
  if (!team) return null
  const { umpire, mentor } = officialsOf(team)
  if (!umpire && !mentor) return null
  return (
    <Stack spacing={0.1} sx={{ mt: 0.5, alignItems: 'center' }}>
      {umpire && <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: '100%' }}>Umpire: <b>{umpire.user_name}</b></Typography>}
      {mentor && <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: '100%' }}>Scorer: <b>{mentor.user_name}</b></Typography>}
    </Stack>
  )
}

const Person: React.FC<{ m: TeamMemberItem | null; role: string; icon: React.ReactNode }> = ({ m, role, icon }) => (
  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.1, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
    <Avatar src={m?.profile_photo_url ?? m?.user_profile_photo_url ?? undefined} sx={{ width: 38, height: 38, bgcolor: '#e0f2fe', color: '#0369a1' }}>
      {m ? m.user_name.slice(0, 1) : icon}
    </Avatar>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: .4, textTransform: 'uppercase' }}>{role}</Typography>
      <Typography sx={{ fontWeight: 800, lineHeight: 1.2 }} noWrap>{m ? m.user_name : 'Not assigned'}</Typography>
    </Box>
  </Stack>
)

// Full panel for one team: leader, umpire, score card mentor, playing XI, subs.
export const TeamDetailsPanel: React.FC<{ team?: TeamItem | null; fallbackName?: string | null; accent?: string }> = ({ team, fallbackName, accent = '#0ea5e9' }) => {
  if (!team) {
    return (
      <Box sx={{ p: 2, borderRadius: 2.5, border: '1.5px dashed #cbd5e1', textAlign: 'center', color: '#94a3b8' }}>
        <Typography sx={{ fontWeight: 800 }}>{fallbackName ?? 'Open spot'}</Typography>
        <Typography variant="body2">{fallbackName ? 'Team details unavailable' : 'Waiting for an opponent'}</Typography>
      </Box>
    )
  }
  const { umpire, mentor, players, subs } = officialsOf(team)
  return (
    <Box sx={{ p: 2, borderRadius: 2.5, border: '1px solid #dbe7f5', borderTop: `4px solid ${accent}`, bgcolor: 'white', height: '100%' }}>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 1.5 }}>
        <Avatar src={team.logo_url ?? undefined} sx={{ width: 44, height: 44, bgcolor: accent }}>{team.name.slice(0, 1)}</Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.15 }} noWrap>{team.name}</Typography>
          <Typography variant="caption" color="text.secondary">Leader: {team.team_leader_name}{team.has_separate_manager ? ` · Manager: ${team.manager?.name}` : ''}</Typography>
        </Box>
      </Stack>
      <Stack spacing={1}>
        <Person m={umpire} role="Umpire" icon={<GavelOutlinedIcon fontSize="small" />} />
        <Person m={mentor} role="Score Card Mentor" icon={<EditNoteOutlinedIcon fontSize="small" />} />
      </Stack>
      {players.length > 0 && (
        <>
          <Divider sx={{ my: 1.5 }} />
          <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569' }}>PLAYING XI ({players.length})</Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: .6, mt: .6 }}>
            {players.map(p => <Chip key={p.id} size="small" label={p.user_name} variant="outlined" />)}
          </Stack>
        </>
      )}
      {subs.length > 0 && (
        <>
          <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mt: 1.25 }}>SUBSTITUTES ({subs.length})</Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: .6, mt: .6 }}>
            {subs.map(p => <Chip key={p.id} size="small" label={p.user_name} variant="outlined" />)}
          </Stack>
        </>
      )}
    </Box>
  )
}
