import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert, Avatar, Box, Button, Card, CardContent, CardMedia, Chip, CircularProgress,
  Container, Grid, Stack, Tab, Tabs, Typography,
} from '@mui/material'
import GroupsIcon from '@mui/icons-material/Groups'
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import HighlightOffIcon from '@mui/icons-material/HighlightOff'
import toast from 'react-hot-toast'
import { getEvents, getMyTeamInvites, acceptTeamInvite, declineTeamInvite } from '../../api/games'
import type { EventItem, TeamMemberItem } from '../../api/games'
import { sportMeta, statusColor } from './sportMeta'

type TabKey = 'all' | 'open' | 'closed' | 'completed'

export function GamesPage() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<EventItem[]>([])
  const [invites, setInvites] = useState<TeamMemberItem[]>([])
  const [inviteBusyId, setInviteBusyId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState<TabKey>('all')
  // Browsing is sport-first: a grid of sport cards, click one to move
  // inside and see just that sport's events.
  const [selectedSport, setSelectedSport] = useState<string | null>(null)

  const loadInvites = () => getMyTeamInvites().then(setInvites).catch(() => setInvites([]))

  const load = () => {
    setLoadError('')
    // Each call is caught independently — previously a single failure
    // (e.g. a 401 from an expired session, or a network/CORS error) made
    // Promise.all reject as a whole, and the outer .catch(console.error)
    // silently swallowed it: the page just rendered "No events here yet"
    // with zero indication anything had gone wrong. Now a failure on any
    // one call surfaces as a visible error banner instead of a misleading
    // empty state, and the other calls still populate normally.
    return Promise.all([
      getEvents().catch(err => { console.error('Failed to load events', err); setLoadError('Could not load events — check your connection and try refreshing.'); return [] as EventItem[] }),
      getMyTeamInvites().catch(err => { console.error('Failed to load invites', err); return [] as TeamMemberItem[] }),
    ])
      .then(([e, inv]) => { setEvents(e); setInvites(inv) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleInviteResponse = async (invite: TeamMemberItem, decision: 'accept' | 'decline') => {
    setInviteBusyId(invite.id)
    try {
      if (decision === 'accept') {
        await acceptTeamInvite(invite.team, invite.id)
        toast.success(`You joined "${invite.team_name}"!`)
      } else {
        await declineTeamInvite(invite.team, invite.id)
        toast.success('Invite declined.')
      }
      loadInvites()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not respond to the invite.')
    } finally {
      setInviteBusyId(null)
    }
  }

  const eventCards = useMemo(
    () => events.map(event => ({ ...event, teamCount: event.teams_count ?? 0 })),
    [events]
  )

  const filtered = useMemo(() => {
    const bySport = selectedSport ? eventCards.filter(e => (e.event_type || 'Other') === selectedSport) : eventCards
    if (tab === 'all') return bySport
    return bySport.filter(e => (e.status || '').toLowerCase() === tab)
  }, [eventCards, tab, selectedSport])

  const sportGroups = useMemo(() => {
    const map = new Map<string, typeof eventCards>()
    eventCards.forEach(e => {
      const key = e.event_type || 'Other'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    })
    return Array.from(map.entries()).map(([sport, evts]) => ({ sport, events: evts }))
  }, [eventCards])

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>

  return (
    <Box sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="xl">
        {/* Hero */}
        <Box sx={{ mb: 3, p: { xs: 2.5, sm: 3.5 }, borderRadius: 4, background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #0ea5e9 130%)', color: 'white', boxShadow: '0 16px 40px rgba(15, 23, 42, 0.20)', position: 'relative', overflow: 'hidden' }}>
          <Box sx={{ position: 'absolute', right: -40, top: -40, width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.06)' }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, position: 'relative' }} spacing={2}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Avatar sx={{ width: 52, height: 52, bgcolor: 'rgba(14,165,233,0.25)', border: '1px solid rgba(255,255,255,0.3)' }}>
                <EmojiEventsOutlinedIcon />
              </Avatar>
              <Box>
                <Typography variant="overline" sx={{ color: '#7dd3fc', letterSpacing: 1.5, fontWeight: 700 }}>Community Sports</Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, color: 'white', lineHeight: 1.15 }}>Games</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.8)', mt: 0.5, maxWidth: 460 }}>
                  Register a team, build your squad, and challenge other neighbourhoods.
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <Button variant="outlined" startIcon={<GroupsIcon />} onClick={() => navigate('/app/games/teams')}
                sx={{ borderColor: 'rgba(255,255,255,0.5)', color: 'white', whiteSpace: 'nowrap', '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.08)' } }}>
                All Teams
              </Button>
            </Stack>
          </Stack>
        </Box>

        {/* My Team Invites — pending until the invitee accepts/declines */}
        {invites.length > 0 && (
          <Card sx={{ mb: 3, borderRadius: 3, border: '1.5px solid #0ea5e955', boxShadow: '0 8px 20px rgba(14,165,233,0.10)' }}>
            <CardContent>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                <HourglassEmptyIcon sx={{ color: '#0ea5e9' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Team Invite{invites.length > 1 ? 's' : ''} Awaiting Your Response ({invites.length})
                </Typography>
              </Stack>
              <Stack spacing={1.5}>
                {invites.map(inv => {
                  // Mirrors the backend notification text exactly: always
                  // show BOTH the squad slot (Player/Substitute/Umpire/
                  // Score Card Mentor) and the specific role, never the
                  // role alone — e.g. "Substitute - Bowler". Umpire/Score
                  // Card Mentor have no separate position, so their role
                  // falls back to their type again ("Umpire - Umpire").
                  const memberTypeLabel = inv.member_type_display || 'Member'
                  const roleLabel = inv.position || memberTypeLabel
                  const combinedLabel = `${memberTypeLabel} - ${roleLabel}`
                  return (
                  <Box key={inv.id} sx={{ border: '1px solid #bae6fd', bgcolor: '#f0f9ff', borderRadius: 2, p: 1.75, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>{inv.team_leader_name} invited you to join "{inv.team_name}"</Typography>
                      <Typography variant="body2" color="text.secondary">
                        You have been selected as a {combinedLabel} for this team.
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Please join the team as a {combinedLabel}.
                      </Typography>
                      <Typography variant="caption" color="text.secondary">{inv.event_name}</Typography>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small" variant="contained" color="success" startIcon={<CheckCircleOutlineIcon />}
                        disabled={inviteBusyId === inv.id} onClick={() => handleInviteResponse(inv, 'accept')}
                      >
                        Accept
                      </Button>
                      <Button
                        size="small" variant="outlined" color="error" startIcon={<HighlightOffIcon />}
                        disabled={inviteBusyId === inv.id} onClick={() => handleInviteResponse(inv, 'decline')}
                      >
                        Decline
                      </Button>
                    </Stack>
                  </Box>
                  )
                })}
              </Stack>
            </CardContent>
          </Card>
        )}

        {loadError && (
          <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => { setLoading(true); load() }}>Retry</Button>}>
            {loadError}
          </Alert>
        )}

        {/* Browse by sport — click a card to move inside */}
        {!selectedSport ? (
          eventCards.length === 0 ? (
            <Card sx={{ borderRadius: 3, border: '1px dashed #cbd5e1', bgcolor: 'transparent' }}>
              <CardContent sx={{ textAlign: 'center', py: 8 }}>
                <EmojiEventsOutlinedIcon sx={{ fontSize: 40, color: '#94a3b8', mb: 1 }} />
                <Typography sx={{ fontWeight: 700 }}>No games here yet</Typography>
                <Typography color="text.secondary">Check back soon — admins post new community events here.</Typography>
              </CardContent>
            </Card>
          ) : (
            <Grid container spacing={2.5}>
              {sportGroups.map(g => {
                const meta = sportMeta(g.sport)
                const Icon = meta.icon
                const openCount = g.events.filter(e => (e.status || '').toLowerCase() === 'open').length
                return (
                  <Grid size={{ xs: 6, sm: 4, md: 3 }} key={g.sport}>
                    <Card
                      onClick={() => {
                        // Cricket is one game holding many tournaments — go straight in
                        // instead of listing game cards.
                        if (g.sport === 'Cricket' && g.events.length > 0) {
                          const first = [...g.events].sort((a, b) => a.id - b.id)[0]
                          navigate(`/app/games/${first.id}`)
                        } else setSelectedSport(g.sport)
                      }}
                      sx={{
                        cursor: 'pointer', borderRadius: 3, border: '1px solid #e2e8f0', textAlign: 'center',
                        transition: 'all .15s', '&:hover': { borderColor: meta.color, transform: 'translateY(-3px)', boxShadow: '0 12px 28px rgba(15,23,42,0.12)' },
                      }}
                    >
                      <CardContent sx={{ py: 3.5 }}>
                        <Icon sx={{ fontSize: 40, color: meta.color, mb: 1 }} />
                        <Typography sx={{ fontWeight: 700 }}>{g.sport}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {g.events.length} event{g.events.length !== 1 ? 's' : ''} · {openCount} open
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                )
              })}
            </Grid>
          )
        ) : (
          <>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2, flexWrap: 'wrap', rowGap: 1 }}>
              <Button size="small" onClick={() => setSelectedSport(null)} sx={{ color: '#475569' }}>← All Sports</Button>
              {(() => {
                const meta = sportMeta(selectedSport)
                const Icon = meta.icon
                return (
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Icon sx={{ color: meta.color }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>{selectedSport}</Typography>
                  </Stack>
                )
              })()}
            </Stack>

            {/* Filters */}
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
              <Tab value="all" label={`All (${sportGroups.find(g => g.sport === selectedSport)?.events.length ?? 0})`} />
              <Tab value="open" label="Open" />
              <Tab value="closed" label="Closed" />
              <Tab value="completed" label="Completed" />
            </Tabs>

            {filtered.length === 0 ? (
              <Card sx={{ borderRadius: 3, border: '1px dashed #cbd5e1', bgcolor: 'transparent' }}>
                <CardContent sx={{ textAlign: 'center', py: 8 }}>
                  <EmojiEventsOutlinedIcon sx={{ fontSize: 40, color: '#94a3b8', mb: 1 }} />
                  <Typography sx={{ fontWeight: 700 }}>No {selectedSport} events here yet</Typography>
                  <Typography color="text.secondary">Check back soon — admins post new community events here.</Typography>
                </CardContent>
              </Card>
            ) : (
              <Grid container spacing={3}>
                {filtered.map(event => {
                  const meta = sportMeta(event.event_type)
                  const Icon = meta.icon
                  return (
                    <Grid size={{ xs: 12, md: 6, lg: 4 }} key={event.id}>
                      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)', border: '1px solid #e2e8f0', transition: 'transform .15s, box-shadow .15s', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 16px 36px rgba(15,23,42,0.14)' } }}>
                        {event.banner_url ? (
                          <CardMedia component="img" height="160" image={event.banner_url} alt={event.name} />
                        ) : (
                          <Box sx={{ height: 160, background: `linear-gradient(135deg, ${meta.color}dd, #0f172a)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Icon sx={{ fontSize: 56, color: 'rgba(255,255,255,0.9)' }} />
                          </Box>
                        )}
                        <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }} spacing={1}>
                            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.25 }}>{event.name}</Typography>
                            <Chip label={event.event_type} size="small" sx={{ bgcolor: `${meta.color}1a`, color: meta.color, fontWeight: 700 }} />
                          </Stack>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, minHeight: 20 }}>
                            {event.description || 'No description added.'}
                          </Typography>
                          <Stack spacing={0.75} sx={{ mb: 2 }}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <LocationOnOutlinedIcon sx={{ fontSize: 17, color: '#94a3b8' }} />
                              <Typography variant="body2">{event.venue}</Typography>
                            </Stack>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <CalendarMonthOutlinedIcon sx={{ fontSize: 17, color: '#94a3b8' }} />
                              <Typography variant="body2">{event.event_date} · {event.event_time}</Typography>
                            </Stack>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <GroupsIcon sx={{ fontSize: 17, color: '#94a3b8' }} />
                              <Typography variant="body2">{event.teamCount}/{event.max_teams} teams · {meta.teamSize} players/team</Typography>
                            </Stack>
                          </Stack>
                          <Chip size="small" label={event.status} color={statusColor(event.status)} sx={{ alignSelf: 'flex-start', mb: 2, textTransform: 'capitalize' }} />
                          <Button variant="contained" fullWidth sx={{ mt: 'auto' }} onClick={() => navigate(`/app/games/${event.id}`)}>View Event</Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  )
                })}
              </Grid>
            )}
          </>
        )}
      </Container>
    </Box>
  )
}
