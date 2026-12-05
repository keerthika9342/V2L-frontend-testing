import React, { useEffect, useState } from 'react'
import {
  Alert, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container,
  Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import HighlightOffIcon from '@mui/icons-material/HighlightOff'
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined'
import toast from 'react-hot-toast'
import { getChallenges, getEvents, getTeams, approveChallenge, rejectChallenge } from '../../api/games'
import type { ChallengeRequestItem, EventItem, TeamItem } from '../../api/games'
import { statusColor } from './sportMeta'

export function AdminGamesPage() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [teams, setTeams] = useState<TeamItem[]>([])
  const [challenges, setChallenges] = useState<ChallengeRequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'awaiting_opponent' | 'pending' | 'approved' | 'rejected'>('pending')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [notes, setNotes] = useState<Record<number, string>>({})

  const load = () => {
    setLoading(true)
    Promise.all([getEvents(), getTeams(), getChallenges()])
      .then(([e, t, c]) => { setEvents(e); setTeams(t); setChallenges(c) })
      .catch(err => { console.error(err); toast.error('Could not load event admin data.') })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const decide = async (id: number, decision: 'approve' | 'reject') => {
    setBusyId(id)
    try {
      if (decision === 'approve') await approveChallenge(id, notes[id])
      else await rejectChallenge(id, notes[id])
      toast.success(decision === 'approve' ? 'Challenge approved — match scheduled.' : 'Challenge rejected.')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not update the request.')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>

  const awaitingOpponent = challenges.filter(c => c.status?.toLowerCase() === 'pending' && c.opponent_status === 'pending')
  const awaitingAdmin = challenges.filter(c => c.status?.toLowerCase() === 'pending' && c.opponent_status === 'accepted')
  const approved = challenges.filter(c => c.status?.toLowerCase() === 'approved')
  const rejected = challenges.filter(c => c.status?.toLowerCase() === 'rejected')

  const filtered = tab === 'awaiting_opponent' ? awaitingOpponent
    : tab === 'pending' ? awaitingAdmin
    : tab === 'approved' ? approved
    : rejected

  return (
    <Box sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="xl">
        <Box sx={{ mb: 3, p: 3, borderRadius: 4, background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)', color: 'white', boxShadow: '0 16px 40px rgba(15, 23, 42, 0.18)', position: 'relative', overflow: 'hidden' }}>
          <Box sx={{ position: 'absolute', right: -40, top: -40, width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.06)' }} />
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', position: 'relative' }}>
            <Avatar sx={{ width: 52, height: 52, bgcolor: 'rgba(14,165,233,0.25)', border: '1px solid rgba(255,255,255,0.3)' }}>
              <VerifiedOutlinedIcon />
            </Avatar>
            <Box>
              <Typography variant="overline" sx={{ color: '#7dd3fc', letterSpacing: 1.5, fontWeight: 700 }}>Review Workspace</Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: 'white', lineHeight: 1.15 }}>Event Management</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.85)', mt: 0.5 }}>Review challenge requests, and keep an eye on events &amp; teams.</Typography>
            </Box>
          </Stack>
        </Box>



        <Stack spacing={3}>
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
                <Tab value="awaiting_opponent" label={`Awaiting Opponent (${awaitingOpponent.length})`} />
                <Tab value="pending" label={`Needs Your Approval (${awaitingAdmin.length})`} />
                <Tab value="approved" label={`Approved (${approved.length})`} />
                <Tab value="rejected" label={`Rejected (${rejected.length})`} />
              </Tabs>

              {filtered.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                  {tab === 'awaiting_opponent' ? 'No challenges waiting on a team response.' : `No ${tab.replace('_', ' ')} challenge requests.`}
                </Typography>
              ) : (
                <Stack spacing={2}>
                  {filtered.map(ch => (
                    <Box key={ch.id} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 2 }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Avatar sx={{ bgcolor: '#0ea5e9' }}>{ch.challenger_team_name?.slice(0, 1)}</Avatar>
                          <Typography sx={{ fontWeight: 700 }}>{ch.challenger_team_name}</Typography>
                          <Chip label="VS" size="small" color="warning" />
                          <Avatar sx={{ bgcolor: '#6366f1' }}>{ch.opponent_team_name?.slice(0, 1)}</Avatar>
                          <Typography sx={{ fontWeight: 700 }}>{ch.opponent_team_name}</Typography>
                        </Stack>
                        <Chip label={ch.status} size="small" color={statusColor(ch.status)} />
                      </Stack>
                      <Typography color="text.secondary" sx={{ mt: 1 }}>
                        {ch.event_name} · Requested by {ch.team_leader_name} · {new Date(ch.request_time).toLocaleString()}
                      </Typography>
                      <Chip
                        size="small" sx={{ mt: 1 }}
                        label={`Opponent: ${ch.opponent_status === 'accepted' ? 'Accepted' : ch.opponent_status === 'declined' ? 'Declined' : 'Awaiting response'}`}
                        color={statusColor(ch.opponent_status)}
                        variant="outlined"
                      />
                      {ch.message && <Alert severity="info" sx={{ mt: 1 }}>{ch.message}</Alert>}

                      {tab === 'pending' && ch.opponent_status === 'accepted' && (
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1.5, alignItems: { sm: 'center' } }}>
                          <TextField
                            size="small" placeholder="Admin note (optional)" fullWidth
                            value={notes[ch.id] ?? ''} onChange={e => setNotes({ ...notes, [ch.id]: e.target.value })}
                          />
                          <Button
                            variant="contained" color="success" startIcon={<CheckCircleOutlineIcon />}
                            disabled={busyId === ch.id} onClick={() => decide(ch.id, 'approve')}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="outlined" color="error" startIcon={<HighlightOffIcon />}
                            disabled={busyId === ch.id} onClick={() => decide(ch.id, 'reject')}
                          >
                            Reject
                          </Button>
                        </Stack>
                      )}
                      {ch.admin_note && tab !== 'pending' && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}><strong>Admin note:</strong> {ch.admin_note}</Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Events ({events.length})</Typography>
              <Stack spacing={1}>
                {events.map(event => (
                  <Box key={event.id} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 1.5, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>{event.name}</Typography>
                      <Typography color="text.secondary" variant="body2">{event.event_type} · {event.venue} · {event.event_date}</Typography>
                    </Box>
                    <Chip label={event.status} size="small" color={statusColor(event.status)} />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Teams ({teams.length})</Typography>
              <Stack spacing={1}>
                {teams.map(team => (
                  <Box key={team.id} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 1.5, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>{team.name}</Typography>
                      <Typography color="text.secondary" variant="body2">{team.event_name} · Leader {team.team_leader_name} · {team.current_members}/{team.max_members}</Typography>
                    </Box>
                    <Chip label={team.status_label || team.status} size="small" color={statusColor(team.status)} />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  )
}
