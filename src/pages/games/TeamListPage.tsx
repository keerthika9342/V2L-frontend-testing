import { isIncomplete } from './RegistrationBanner'
import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Grid, Stack, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import GroupsIcon from '@mui/icons-material/Groups'
import { getTeams } from '../../api/games'
import type { TeamItem } from '../../api/games'
import { useAuthStore } from '../../store/authStore'
import { sportMeta, statusColor, challengeStatusMeta } from './sportMeta'
import { useDevMode } from '../../hooks/useDevMode'
import { DevModeBadge } from './DevModeBadge'

export function TeamListPage() {
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const devMode = useDevMode()
  const [teams, setTeams] = useState<TeamItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getTeams().then(setTeams).catch(console.error).finally(() => setLoading(false))
  }, [])

  // "Mine" means led OR any accepted membership (Player/Substitute/Umpire/
  // Score Card Mentor) — checking team_leader alone missed every
  // non-leader member, so their own team never got pinned/highlighted.
  const isMyTeam = (team: TeamItem) =>
    !!user && (team.team_leader === user.id || !!team.members?.some(m => m.user === user.id && m.status === 'accepted'))

  const sorted = useMemo(() => {
    if (!user) return teams
    return [...teams].sort((a, b) => (isMyTeam(b) ? 1 : 0) - (isMyTeam(a) ? 1 : 0))
  }, [teams, user])

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>

  return (
    <Box className="v2l-cricket-page" sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="xl">
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/app/games')} sx={{ mb: 2, color: '#475569' }}>Back to Games</Button>

        <Box sx={{ mb: 3, p: { xs: 2.5, sm: 3.5 }, borderRadius: 4, background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #0ea5e9 130%)', color: 'white', boxShadow: '0 16px 40px rgba(15, 23, 42, 0.20)', position: 'relative', overflow: 'hidden' }}>
          <Box sx={{ position: 'absolute', right: -40, top: -40, width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.06)' }} />
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', position: 'relative' }}>
            <Avatar sx={{ width: 52, height: 52, bgcolor: 'rgba(14,165,233,0.25)', border: '1px solid rgba(255,255,255,0.3)' }}>
              <GroupsIcon />
            </Avatar>
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="overline" sx={{ color: '#7dd3fc', letterSpacing: 1.5, fontWeight: 700 }}>All Registrations</Typography>
                {devMode && <DevModeBadge />}
              </Stack>
              <Typography variant="h4" sx={{ fontWeight: 800, color: 'white', lineHeight: 1.15 }}>All Teams</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.8)', mt: 0.5 }}>Your team is pinned to the top — click any team to view its full roster.</Typography>
            </Box>
          </Stack>
        </Box>

        <Grid container spacing={2}>
          {sorted.map(team => {
            const meta = sportMeta((team as any).event_type ?? '')
            const isMine = isMyTeam(team)
            const isLeaderHere = !!user && team.team_leader === user.id
            return (
              <Grid size={{ xs: 12, md: 6, lg: 4 }} key={team.id}>
                <Card
                  sx={{
                    borderRadius: 3, height: '100%',
                    border: isMine ? '2px solid #0ea5e9' : '1px solid #e2e8f0',
                    boxShadow: isMine ? '0 12px 32px rgba(14,165,233,0.20)' : '0 6px 18px rgba(15,23,42,0.06)',
                    transition: 'transform .15s, box-shadow .15s',
                    '&:hover': { transform: 'translateY(-2px)' },
                  }}
                >
                  <CardContent>
                    <Stack direction="row" spacing={1.5} sx={{ mb: 1, alignItems: 'center' }}>
                      <Avatar src={team.logo_url ?? undefined} sx={{ bgcolor: meta.color }}>{team.name.slice(0, 1)}</Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }} noWrap>{team.name}</Typography>
                          {isMine && <Chip label="OUR TEAM" size="small" color="primary" />}
                        </Stack>
                        <Typography variant="body2" color="text.secondary" noWrap>{team.event_name}</Typography>
                      </Box>
                    </Stack>
                    <Typography variant="body2"><strong>Leader:</strong> {team.team_leader_name}</Typography>
                    {team.has_separate_manager && <Typography variant="body2"><strong>Manager:</strong> {team.manager?.name}</Typography>}
                    {!!team.sponsors?.length && <Typography variant="body2"><strong>Sponsors:</strong> {team.sponsors.map(x => x.name).join(', ')}</Typography>}
                    <Typography variant="body2"><strong>Members:</strong> {team.current_members}/{team.max_members}</Typography>
                    {isIncomplete(team) ? (
                      <Chip sx={{ mt: 1, fontWeight: 800 }} size="small" color="warning"
                        label={`Incomplete - ${team.registration_progress?.members_added ?? 0} of ${team.registration_progress?.members_required ?? 15} members added`} />
                    ) : team.challenge_status && team.challenge_status !== 'forming' ? (
                      (() => {
                        const csMeta = challengeStatusMeta(team.challenge_status)
                        return (
                          <Chip
                            sx={{ mt: 1, bgcolor: csMeta.bg, color: csMeta.fg, fontWeight: 700 }}
                            size="small" label={team.challenge_status_label || csMeta.label}
                          />
                        )
                      })()
                    ) : (
                      <Chip sx={{ mt: 1 }} size="small" label={team.status_label || team.status} color={statusColor(team.status)} variant="outlined" />
                    )}
                    <Button
                      size="small" variant="contained" fullWidth sx={{ mt: 2, bgcolor: meta.color, '&:hover': { bgcolor: meta.color, filter: 'brightness(0.92)' } }}
                      onClick={() => navigate(`/app/games/teams/${team.id}`)}
                    >
                      {isIncomplete(team) && isLeaderHere ? 'Continue Registration' : isLeaderHere ? 'Manage Team' : isMine ? 'View My Team' : 'View Team'}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
          {sorted.length === 0 && (
            <Grid size={12}>
              <Card sx={{ borderRadius: 3, border: '1px dashed #cbd5e1', bgcolor: 'transparent' }}>
                <CardContent sx={{ textAlign: 'center', py: 8 }}>
                  <GroupsIcon sx={{ fontSize: 40, color: '#94a3b8', mb: 1 }} />
                  <Typography sx={{ fontWeight: 700 }}>No teams registered yet</Typography>
                  <Typography color="text.secondary">Head to an event and create the first team.</Typography>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      </Container>
    </Box>
  )
}
