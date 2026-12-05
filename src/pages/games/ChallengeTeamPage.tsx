import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Alert, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container,
  Grid, Stack, TextField, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi'
import SendIcon from '@mui/icons-material/Send'
import toast from 'react-hot-toast'
import { getTeam, getTeams, getEvent, createChallenge, getChallenges, getTeamMembers, getTournaments } from '../../api/games'
import type { TeamItem, EventItem, ChallengeRequestItem, TournamentItem } from '../../api/games'
import { useAuthStore } from '../../store/authStore'
import { sportMeta, statusColor, challengeStatusMeta } from './sportMeta'
import { useDevMode } from '../../hooks/useDevMode'
import { DevModeBadge } from './DevModeBadge'
import { CricketChallengePicker } from './CricketChallengePicker'

// DRF error payloads come in a few different shapes: {"detail": "..."} for
// permission/lookup errors, and {"non_field_errors": ["msg"]} for
// serializer-wide validate() checks (e.g. "a pending challenge already
// exists between these teams"). Only checking .detail was silently
// swallowing the real reason.
const extractErrorMessage = (data: any): string | null => {
  if (!data || typeof data !== 'object') return null
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length) return data.non_field_errors[0]
  for (const key of Object.keys(data)) {
    const val = data[key]
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0]
    if (typeof val === 'string') return val
  }
  return null
}

export function ChallengeTeamPage() {
  const { teamId } = useParams()
  const [searchParams] = useSearchParams()
  const preselectedOpponentId = searchParams.get('opponent')
  const preselectedTournamentId = searchParams.get('tournament')
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const devMode = useDevMode()

  const [team, setTeam] = useState<TeamItem | null>(null)
  const [event, setEvent] = useState<EventItem | null>(null)
  const [opponents, setOpponents] = useState<TeamItem[]>([])
  const [existingChallenges, setExistingChallenges] = useState<ChallengeRequestItem[]>([])
  const [selected, setSelected] = useState<TeamItem | null>(null)
  const [message, setMessage] = useState('')
  // Which specific Initial Match tournament fixture (e.g. Demo1/Demo2) this
  // challenge is for — only shown as a choice when the event actually has
  // more than one; auto-picked silently when there's exactly one, and left
  // unset (old behaviour) when there are none.
  const [tournamentOptions, setTournamentOptions] = useState<TournamentItem[]>([])
  const [selectedTournamentId, setSelectedTournamentId] = useState<number | null>(null)
  // Arrived with ?tournament=<id> but that match slot is no longer open
  // (someone else took it meanwhile).
  const [tournamentGone, setTournamentGone] = useState(false)
  const [ownUmpireName, setOwnUmpireName] = useState<string | null>(null)
  const [ownMentorName, setOwnMentorName] = useState<string | null>(null)
  const [isCricket, setIsCricket] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  // Synchronous guard (a ref, not state) against fast double-clicks/taps
  // firing two challenge requests before the button's disabled state has
  // re-rendered — otherwise the first request succeeds and the second
  // fails right after (duplicate challenge), leaving a stray error on
  // screen even though the challenge went through fine.
  const sendingRef = useRef(false)

  useEffect(() => {
    const load = async () => {
      if (!teamId) return
      try {
        const t = await getTeam(Number(teamId))
        // Only teams registered for the SAME event are valid opponents —
        // each event has its own sport and squad size (e.g. Cricket = 13
        // players), so challenging across events never made sense. Was
        // previously showing every team app-wide; narrowed to same-event
        // teams only.
        const ev = await getEvent(t.event)
        // Cricket challenges live in the tournament ladder (ranks, tickets, rematch rules) —
        // the dedicated picker below lists the approved teams of the team's own tournament + level.
        if (ev.event_type === 'Cricket') {
          setTeam(t)
          setEvent(ev)
          setIsCricket(true)
          return
        }
        const [eventTeams, challenges] = await Promise.all([
          getTeams(t.event), getChallenges().catch(() => [] as ChallengeRequestItem[]),
        ])
        setTeam(t)
        setEvent(ev)
        const oppList = eventTeams.filter(o => o.id !== t.id)
        setOpponents(oppList)
        setExistingChallenges(challenges)
        if (preselectedOpponentId) {
          const match = oppList.find(o => o.id === Number(preselectedOpponentId))
          if (match) setSelected(match)
        }
        // Which Initial Match tournament fixtures exist for this event —
        // if there's more than one (e.g. Demo1-4), the challenger picks
        // which one this challenge is for.
        getTournaments(t.event, 'initial_match')
          .then(all => {
            // Only match slots that can still take this challenge: no match
            // yet and no challenge already in flight. Slots with a team
            // already waiting are kept — but a challenge for those has to
            // be against that team (see `waitingTeamId` below).
            const opts = all.filter(o => o.slot_status == null || o.slot_status === 'open' || o.slot_status === 'waiting')
              .sort((a, b) => a.id - b.id)
            setTournamentOptions(opts)
            if (preselectedTournamentId && opts.some(o => o.id === Number(preselectedTournamentId))) {
              setSelectedTournamentId(Number(preselectedTournamentId))
            } else if (preselectedTournamentId) {
              setTournamentGone(true)
            } else if (opts.length === 1) {
              setSelectedTournamentId(opts[0].id)
            }
          })
          .catch(console.error)
        // Own team's designated (accepted) Umpire and Score Card Mentor —
        // fixed roster roles, shown read-only here since they're no longer
        // picked per-challenge.
        getTeamMembers(t.id)
          .then(members => {
            const ump = members.find(m => m.member_type === 'umpire' && m.status === 'accepted')
            const mentor = members.find(m => m.member_type === 'mentor' && m.status === 'accepted')
            setOwnUmpireName(ump?.user_name ?? null)
            setOwnMentorName(mentor?.user_name ?? null)
          })
          .catch(console.error)
      } catch (err) {
        console.error(err)
        toast.error('Could not load teams for this event.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [teamId])

  const handleSend = async () => {
    if (!team || !event || !selected || !user) return
    if (sendingRef.current) return
    if (selected.can_challenge === false) {
      setError(`\"${selected.name}\" team must complete all 17 accepted members before a challenge can be sent.`)
      return
    }
    const alreadyLive = existingChallenges.some(c =>
      ((c.challenger_team === team.id && c.opponent_team === selected.id) ||
       (c.challenger_team === selected.id && c.opponent_team === team.id)) &&
      c.status === 'pending'
    )
    if (alreadyLive) {
      setError('A pending challenge already exists between these teams.')
      return
    }
    sendingRef.current = true
    setSending(true)
    setError('')
    try {
      // challenger_umpire/challenger_mentor are derived server-side from
      // this team's roster — not sent from here.
      await createChallenge({
        challenger_team: team.id,
        opponent_team: selected.id,
        event: event.id,
        team_leader: user.id,
        message,
        ...(selectedTournamentId ? { tournament: selectedTournamentId } : {}),
      })
      toast.success(`Challenge sent to ${selected.name}!`)
      navigate(`/app/games/teams/${team.id}`)
    } catch (err: any) {
      setError(extractErrorMessage(err?.response?.data) || 'Could not send the challenge.')
    } finally {
      setSending(false)
      sendingRef.current = false
    }
  }

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
  if (!team || !event) return <Typography sx={{ p: 4 }}>Team not found.</Typography>
  if (isCricket) {
    return (
      <CricketChallengePicker
        team={team} event={event}
        preselectedSeriesId={searchParams.get('series') ? Number(searchParams.get('series')) : null}
        preselectedOpponentId={preselectedOpponentId ? Number(preselectedOpponentId) : null}
      />
    )
  }

  const meta = sportMeta(event.event_type)
  const Icon = meta.icon
  // Our own team may already be mid-challenge (sent/received/awaiting
  // admin) or already matched — in any of those states we cannot send a
  // new challenge at all, per the "one active challenge per team" rule.
  const ourStatus = team.challenge_status
  const weCanChallenge = (team.can_challenge ?? true) && (!ourStatus || ourStatus === 'available')

  // When we came from a specific match ("Challenge" on Match 3), that match
  // is fixed — no picker. If a team is already waiting in it, that team is
  // the only valid opponent for this challenge.
  const lockedSlot = preselectedTournamentId
    ? tournamentOptions.find(o => o.id === Number(preselectedTournamentId)) ?? null
    : null
  const waitingTeamId = lockedSlot
    ? [lockedSlot.team_a, lockedSlot.team_b].find((id): id is number => !!id && id !== team.id) ?? null
    : null
  const visibleOpponents = waitingTeamId ? opponents.filter(o => o.id === waitingTeamId) : opponents
  const slotLabel = (o: TournamentItem) => `${o.series_name ? `${o.series_name} · ` : ''}${o.name}`

  return (
    <Box sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="md">
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`/app/games/teams/${team.id}`)} sx={{ mb: 2, color: '#475569' }}>
          Back to {team.name}
        </Button>

        <Stack spacing={3}>
          {/* Hero */}
          <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.10)' }}>
            <Box sx={{ background: `linear-gradient(135deg, ${meta.color}, #0f172a)`, color: 'white', p: { xs: 2.5, sm: 4 } }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,0.18)' }}><SportsKabaddiIcon /></Avatar>
                <Box>
                  <Chip icon={<Icon sx={{ color: 'white !important' }} />} label={event.name} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, mb: 0.5 }} />
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="h5" sx={{ fontWeight: 800 }}>Choose Opponent Team</Typography>
                    {devMode && <DevModeBadge sx={{ bgcolor: 'rgba(255,255,255,0.9)' }} />}
                  </Stack>
                  <Typography sx={{ color: 'rgba(255,255,255,0.85)' }}>Select a team for <b>{team.name}</b> to challenge.</Typography>
                  {preselectedTournamentId && lockedSlot && (
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)', mt: 0.5 }}>
                      Challenging for <b>{slotLabel(lockedSlot)}</b>
                      {waitingTeamId ? ' — a team is already waiting there, so they are the only team you can challenge for it.' : '.'}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Box>
          </Card>


          {error ? <Alert severity="error">{error}</Alert> : null}

          {tournamentGone && (
            <Alert severity="warning">
              That match is no longer open — someone else took it. Go back to the tournament and pick another one.
            </Alert>
          )}

          {!weCanChallenge && (
            <Alert severity="info">
              {ourStatus === 'matched' || ourStatus === 'match_completed'
                ? `"${team.name}" is already matched and cannot send another challenge.`
                : `"${team.name}" already has an active challenge in progress — you can't send another until it's resolved.`}
            </Alert>
          )}

          <Card sx={{ borderRadius: 3, boxShadow: '0 10px 24px rgba(15,23,42,0.08)', border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1.5 }}>
                {visibleOpponents.length} team{visibleOpponents.length === 1 ? '' : 's'} available to challenge
              </Typography>
              {visibleOpponents.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>No other teams have registered for this event yet.</Typography>
              ) : (
                <Grid container spacing={2}>
                  {visibleOpponents.map(o => {
                    const isSelected = selected?.id === o.id
                    // A team only has a Challenge button when it's Registered,
                    // Squad Full, not already matched, and has no active
                    // challenge of its own (challenge_status === 'available').
                    // Everything else is shown for visibility but can't be
                    // selected — matching Step 1 of the Team Challenge flow.
                    const oStatus = o.challenge_status
                    const isEligible = weCanChallenge && (!oStatus || oStatus === 'available')
                    const csMeta = oStatus && oStatus !== 'available' ? challengeStatusMeta(oStatus) : null
                    const notFullLabel = oStatus === 'forming'
                      ? `Squad not full (${o.current_players ?? 0}/${o.required_players ?? 11}P + ${o.current_substitutes ?? 0}/${o.required_substitutes ?? 4}S + ${o.current_umpires ?? 0}/${o.required_umpires ?? 1}U + ${o.current_mentors ?? 0}/${o.required_mentors ?? 1}M)`
                      : null
                    return (
                      <Grid size={{ xs: 12, sm: 6, md: 4 }} key={o.id}>
                        <Box
                          onClick={() => { if (isEligible) setSelected(o) }}
                          sx={{
                            height: '100%', cursor: isEligible ? 'pointer' : 'default', borderRadius: 2, p: 2,
                            border: isSelected ? `2px solid ${meta.color}` : csMeta ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                            bgcolor: isSelected ? `${meta.color}0d` : csMeta ? '#fffbeb' : '#f8fafc',
                            opacity: isEligible ? 1 : 0.85,
                            transition: 'transform .1s, box-shadow .1s',
                            '&:hover': isEligible ? { transform: 'translateY(-2px)', boxShadow: '0 8px 20px rgba(15,23,42,0.10)' } : {},
                          }}
                        >
                          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.5 }}>
                            <Avatar src={o.logo_url ?? undefined} sx={{ bgcolor: meta.color, width: 44, height: 44 }}>{o.name.slice(0, 1)}</Avatar>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography sx={{ fontWeight: 700 }} noWrap>{o.name}</Typography>
                              <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
                                <Chip size="small" label={o.status_label || o.status} color={statusColor(o.status)} variant="outlined" sx={{ mt: 0.5 }} />
                              </Stack>
                            </Box>
                          </Stack>
                          <Typography variant="body2" color="text.secondary">Captain: {o.team_leader_name}</Typography>
                          <Typography variant="body2" color="text.secondary">{o.current_members}/{o.max_members} players</Typography>
                          {csMeta && (
                            <Chip size="small" label={o.challenge_status_label || csMeta.label} sx={{ mt: 1, bgcolor: csMeta.bg, color: csMeta.fg, fontWeight: 700 }} />
                          )}
                          {notFullLabel && (
                            <Chip size="small" label={notFullLabel} sx={{ mt: 1, bgcolor: '#f1f5f9', color: '#475569', fontWeight: 600 }} />
                          )}
                        </Box>
                      </Grid>
                    )
                  })}
                </Grid>
              )}
            </CardContent>
          </Card>

          {selected && weCanChallenge && (
            <Card sx={{ borderRadius: 3, boxShadow: '0 10px 24px rgba(15,23,42,0.08)', border: `1.5px solid ${meta.color}55` }}>
              <CardContent>
                <Typography sx={{ fontWeight: 700, mb: 1 }}>Challenging {selected.name}</Typography>

                {lockedSlot && (
                  <Chip size="small" label={`Match: ${slotLabel(lockedSlot)}`} sx={{ mb: 2, bgcolor: '#e0f2fe', color: '#075985', fontWeight: 700 }} />
                )}
                {!preselectedTournamentId && tournamentOptions.length === 0 && (
                  <Typography color="error" sx={{ mb: 2 }}>No open match slot is available for this game. Ask the admin to add one.</Typography>
                )}
                {!preselectedTournamentId && tournamentOptions.length > 1 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                      Which match is this for?
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                      {tournamentOptions.map(opt => (
                        <Chip
                          key={opt.id}
                          label={slotLabel(opt)}
                          onClick={() => setSelectedTournamentId(opt.id)}
                          color={selectedTournamentId === opt.id ? 'primary' : 'default'}
                          variant={selectedTournamentId === opt.id ? 'filled' : 'outlined'}
                          sx={selectedTournamentId === opt.id ? { bgcolor: meta.color } : {}}
                        />
                      ))}
                    </Stack>
                  </Box>
                )}

                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
                  <Chip size="small" label={`Umpire: ${ownUmpireName ?? 'Not set'}`} sx={{ bgcolor: '#f1f5f9', color: '#334155', fontWeight: 600 }} />
                  <Chip size="small" label={`Score Card Mentor: ${ownMentorName ?? 'Not set'}`} sx={{ bgcolor: '#f1f5f9', color: '#334155', fontWeight: 600 }} />
                </Stack>

                <TextField
                  label="Challenge Message (optional)" multiline minRows={3} fullWidth sx={{ mt: 2 }}
                  value={message} onChange={e => setMessage(e.target.value)}
                  placeholder={`Enter a message for ${selected.name}…`}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                  {selected.name} will see your team's name, your Umpire, and your Score Card Mentor, and can Accept or Reject. If rejected (with a reason), replace your team's Umpire and resend. Once accepted, an admin gives final approval to schedule the match.
                </Typography>
                <Button
                  variant="contained" startIcon={<SendIcon />} sx={{ mt: 2, bgcolor: meta.color, '&:hover': { bgcolor: meta.color, filter: 'brightness(0.92)' } }}
                  disabled={sending || !ownUmpireName || tournamentGone || selected.can_challenge === false || !selectedTournamentId} onClick={handleSend}
                >
                  {sending ? 'Sending…' : 'Send Challenge Request'}
                </Button>
              </CardContent>
            </Card>
          )}
        </Stack>
      </Container>
    </Box>
  )
}
