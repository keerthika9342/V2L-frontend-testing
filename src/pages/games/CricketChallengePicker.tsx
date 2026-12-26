import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi'
import toast from 'react-hot-toast'
import type { EventItem, TeamItem } from '../../api/games'
import {
  answerLadderChallenge, apiErrorText, getLadderChallenges, getLadderEntry, getTeamLadderTournaments,
  sendLadderChallenge, withdrawLadderChallenge,
  type LadderChallenge, type LadderEntryResponse, type OpponentOption, type TeamLadderTournament,
} from '../../api/cricketLadder'
import { useAuthStore } from '../../store/authStore'
import { ladderChallengeStage } from './ladderChallengeStatus'

// "Challenge Team" for Cricket.  A cricket team plays inside its own tournament and level, so this page
//   1. finds the tournament the team is approved in,
//   2. lists the approved teams of the same tournament + level (never itself),
//   3. disables a team that is busy / already challenged / on cool-down, and says why,
//   4. sends the challenge and shows its Accept / Reject status.

type Props = {
  team: TeamItem
  event: EventItem
  preselectedSeriesId?: number | null
  preselectedOpponentId?: number | null
}

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export function CricketChallengePicker({ team, event, preselectedSeriesId, preselectedOpponentId }: Props) {
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const isLeader = !!user && team.team_leader === user.id

  const [tournaments, setTournaments] = useState<TeamLadderTournament[] | null>(null)
  const [seriesId, setSeriesId] = useState<number | null>(null)
  const [data, setData] = useState<LadderEntryResponse | null>(null)
  const [challenges, setChallenges] = useState<LadderChallenge[]>([])
  const [loadingSeries, setLoadingSeries] = useState(false)
  const [busy, setBusy] = useState(false)
  const [target, setTarget] = useState<OpponentOption | null>(null)
  const [form, setForm] = useState({ message: '', venue: '', date: '', time: '' })
  const [declineFor, setDeclineFor] = useState<LadderChallenge | null>(null)
  const [declineReason, setDeclineReason] = useState('')

  // 1. which tournaments is this team in?
  useEffect(() => {
    let live = true
    getTeamLadderTournaments(team.id)
      .then(list => {
        if (!live) return
        setTournaments(list)
        const joined = list.filter(t => t.state === 'joined')
        const pick = joined.find(t => t.series === preselectedSeriesId) ?? joined.find(t => !t.finalized) ?? joined[0] ?? null
        setSeriesId(pick ? pick.series : null)
      })
      .catch(() => { if (live) { setTournaments([]); toast.error('Could not load your tournaments.') } })
    return () => { live = false }
  }, [team.id, preselectedSeriesId])

  // 2. opponents + challenges of that tournament
  const refresh = useCallback(async (sid: number) => {
    const [entry, list] = await Promise.all([
      getLadderEntry(sid, team.id),
      getLadderChallenges(sid).catch(() => [] as LadderChallenge[]),
    ])
    setData(entry)
    if (entry.entry?.promoted && entry.entry.promoted_to_series) {
      const next = await getTeamLadderTournaments(team.id)
      setTournaments(next)
      setSeriesId(entry.entry.promoted_to_series)
    }
    setChallenges(list.filter(c => c.challenger_team === team.id || c.opponent_team === team.id))
  }, [team.id])

  useEffect(() => {
    if (seriesId == null) { setData(null); setChallenges([]); return }
    let live = true
    setLoadingSeries(true)
    refresh(seriesId)
      .catch(e => { if (live) toast.error(apiErrorText(e, 'Could not load the opponents.')) })
      .finally(() => { if (live) setLoadingSeries(false) })
    return () => { live = false }
  }, [seriesId, refresh])

  // arrived with ?opponent=<id> — open that team's dialog once the list is there
  useEffect(() => {
    if (!preselectedOpponentId || !data) return
    const o = data.opponents.find(x => x.team === preselectedOpponentId)
    if (o && o.can_challenge) setTarget(o)
  }, [preselectedOpponentId, data])

  const act = async (fn: () => Promise<unknown>, ok: string, fail: string) => {
    setBusy(true)
    try { await fn(); toast.success(ok); if (seriesId != null) await refresh(seriesId) }
    catch (e) { toast.error(apiErrorText(e, fail)) }
    finally { setBusy(false) }
  }

  const send = async () => {
    if (!target || seriesId == null) return
    setBusy(true)
    try {
      await sendLadderChallenge({
        challenger_team: team.id, opponent_team: target.team, event: event.id, series: seriesId,
        message: form.message.trim() || undefined, venue: form.venue.trim() || undefined,
        proposed_date: form.date || undefined, proposed_time: form.time || undefined,
      })
      toast.success(`Challenge sent to ${target.team_name}.`)
      setTarget(null)
      setForm({ message: '', venue: '', date: '', time: '' })
      await refresh(seriesId)
    } catch (e) {
      toast.error(apiErrorText(e, 'Could not send the challenge.'))
      if (seriesId != null) refresh(seriesId).catch(() => undefined)   // the list may have changed under us
    } finally { setBusy(false) }
  }

  const joined = (tournaments ?? []).filter(t => t.state === 'joined')
  const waiting = (tournaments ?? []).filter(t => t.state === 'pending' || t.state === 'rejected')
  const current = joined.find(t => t.series === seriesId) ?? null
  // never offer the team's own card, whatever the server sends
  const opponents = (data?.opponents ?? []).filter(o => o.team !== team.id)
  const entry = data?.entry ?? null
  const outgoingPending = challenges.find(c => c.status === 'pending' && c.challenger_team === team.id)

  const openTournaments = () => navigate(`/app/games/${event.id}`)

  const challengeCard = (c: LadderChallenge) => {
    const sent = c.challenger_team === team.id
    const stage = ladderChallengeStage(c, sent)
    return (
      <Box key={c.id} sx={{ border: '1px solid #e2e8f0', bgcolor: c.status === 'pending' ? '#fffbeb' : '#f8fafc', borderRadius: 2, p: 1.75 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography sx={{ fontWeight: 700 }}>{sent ? `You → ${c.opponent_team_name}` : `${c.challenger_team_name} → You`}</Typography>
            <Typography variant="caption" color="text.secondary">
              {c.ladder_level_display || 'Tournament'} · sent {fmtDate(c.request_time)}
              {c.status === 'pending' && c.expires_at ? ` · reply by ${fmtDate(c.expires_at)}` : ''}
              {c.ticket_required ? ` · ticket ${c.ticket_consumed ? 'used' : 'refunded'}` : ''}
            </Typography>
            {c.message && <Typography variant="body2" sx={{ mt: 0.5 }}>“{c.message}”</Typography>}
            {c.status === 'rejected' && c.closed_reason === 'declined' && c.rejection_reason && (
              <Typography variant="body2" color="error" sx={{ mt: 0.5 }}>Reason: {c.rejection_reason}</Typography>
            )}
          </Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            <Chip size="small" label={stage.label} color={stage.color} />
            {c.status === 'pending' && !sent && isLeader && (
              <>
                <Button size="small" variant="contained" color="success" disabled={busy}
                  onClick={() => act(() => answerLadderChallenge(c.id, true), 'Challenge accepted — the match is scheduled.', 'Could not accept.')}>Accept</Button>
                <Button size="small" variant="outlined" color="error" disabled={busy}
                  onClick={() => { setDeclineFor(c); setDeclineReason('') }}>Reject</Button>
              </>
            )}
            {c.status === 'pending' && sent && isLeader && (
              <Button size="small" variant="outlined" disabled={busy}
                onClick={() => act(() => withdrawLadderChallenge(c.id), 'Challenge withdrawn.', 'Could not withdraw.')}>Withdraw</Button>
            )}
          </Stack>
        </Stack>
      </Box>
    )
  }

  return (
    <Box sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Box sx={{ maxWidth: 900, mx: 'auto', px: { xs: 1.5, sm: 3 } }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`/app/games/teams/${team.id}`)} sx={{ mb: 2, color: '#475569' }}>
          Back to {team.name}
        </Button>

        <Stack spacing={2.5}>
          <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 12px 32px rgba(15,23,42,0.10)' }}>
            <Box sx={{ background: 'linear-gradient(135deg, #1d4ed8, #0f172a)', color: 'white', p: { xs: 2.5, sm: 4 } }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <SportsKabaddiIcon sx={{ fontSize: 44 }} />
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>Choose Opponent Team</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.85)' }}>
                    Select a team for <b>{team.name}</b> to challenge.
                    {current ? <> You play in <b>{current.name}</b>{entry ? ` · ${entry.level_display}` : ''}.</> : null}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Card>

          {!isLeader && <Alert severity="info">Only the team leader can send or answer challenges.</Alert>}

          {tournaments === null ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
          ) : joined.length === 0 ? (
            <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
              <CardContent>
                <Typography sx={{ fontWeight: 800, mb: 1 }}>Your team is not in a tournament yet</Typography>
                {waiting.length > 0 ? (
                  <Stack spacing={1} sx={{ mb: 2 }}>
                    {waiting.map(t => (
                      <Alert key={t.series} severity={t.state === 'pending' ? 'info' : 'warning'}>
                        <b>{t.name}</b>{t.place_name ? ` (${t.place_name})` : ''} —{' '}
                        {t.state === 'pending'
                          ? 'registered, waiting for the admin to approve your team. You can challenge teams as soon as it is approved.'
                          : 'the admin rejected this registration. Open the tournament to apply again.'}
                      </Alert>
                    ))}
                  </Stack>
                ) : (
                  <Typography color="text.secondary" sx={{ mb: 2 }}>
                    A cricket team challenges other teams inside a tournament. Register “{team.name}” in a tournament of your area, and once the admin approves it you can pick an opponent here.
                  </Typography>
                )}
                <Button variant="contained" onClick={openTournaments}>Open tournaments</Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {joined.length > 1 && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>Tournament</Typography>
                  <ToggleButtonGroup size="small" exclusive value={seriesId} onChange={(_, v) => v && setSeriesId(v)} sx={{ flexWrap: 'wrap' }}>
                    {joined.map(t => <ToggleButton key={t.series} value={t.series} sx={{ textTransform: 'none' }}>{t.name}{t.finalized ? ' (finished)' : ''}</ToggleButton>)}
                  </ToggleButtonGroup>
                </Box>
              )}

              {entry && (
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                  <Chip color="primary" label={`${entry.level_display}${current?.place_name ? ` · ${current.place_name}` : ''}`} />
                  <Chip variant="outlined" label={`Rank ${entry.rank} of ${entry.pool_size}`} />
                  <Chip variant="outlined" label={`${entry.points} pts · P ${entry.played} W ${entry.won} L ${entry.lost}`} />
                </Stack>
              )}

              {outgoingPending && (
                <Alert severity="info">
                  You already challenged <b>{outgoingPending.opponent_team_name}</b> and are waiting for the reply. You can send another challenge once they answer or you withdraw it.
                </Alert>
              )}
              {entry?.has_unplayed_match && (
                <Alert severity="info">Your team has a match waiting to be played — finish it before challenging again.</Alert>
              )}

              <Card sx={{ borderRadius: 3, boxShadow: '0 10px 24px rgba(15,23,42,0.08)', border: '1px solid #e2e8f0' }}>
                <CardContent>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1.5 }}>
                    {loadingSeries ? 'Loading teams…' : `${opponents.filter(o => o.can_challenge).length} of ${opponents.length} approved team${opponents.length === 1 ? '' : 's'} in your tournament and level can be challenged now`}
                  </Typography>
                  {loadingSeries ? <CircularProgress size={24} /> : opponents.length === 0 ? (
                    <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                      No other approved team is in your tournament and level yet.
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {opponents.map(o => (
                        <Box key={o.team} sx={{
                          display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', p: 1.75, borderRadius: 2,
                          border: o.can_challenge ? '1px solid #e2e8f0' : '1px solid #fde68a',
                          bgcolor: o.can_challenge ? '#f8fafc' : '#fffbeb',
                        }}>
                          <Typography sx={{ fontWeight: 800, width: 36 }}>#{o.rank}</Typography>
                          <Box sx={{ flex: 1, minWidth: 180 }}>
                            <Typography sx={{ fontWeight: 700 }}>{o.team_name}
                              {o.top_four && <Chip size="small" color="success" label="Top 4" sx={{ ml: 1, height: 18, fontSize: 11 }} />}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {o.points} pts · P {o.played} W {o.won} L {o.lost} · Leader {o.team_leader_name}
                            </Typography>
                            {!o.can_challenge && <Typography variant="caption" sx={{ display: 'block', color: '#b45309' }}>{o.reason}</Typography>}
                          </Box>
                          {o.can_challenge && (
                            <Chip size="small" variant="outlined" color={o.ticket_required ? 'warning' : 'success'} label={o.ticket_required ? '1 ticket' : 'Free'} />
                          )}
                          <Button variant="contained" size="small" disabled={!isLeader || !o.can_challenge || busy}
                            onClick={() => setTarget(o)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                            Challenge
                          </Button>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>

              <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5 }}>Challenge requests</Typography>
                  {challenges.length === 0
                    ? <Typography color="text.secondary">No challenge yet. Pick a team above and send one.</Typography>
                    : <Stack spacing={1.5}>{challenges.map(challengeCard)}</Stack>}
                </CardContent>
              </Card>
            </>
          )}
        </Stack>
      </Box>

      <Dialog open={!!target} onClose={() => !busy && setTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Challenge {target?.team_name}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {target?.ticket_required
              ? <Alert severity="warning">{target.team_name} is in the top 4 and your team is not, so this costs <b>1 ticket</b> (refunded if they reject or do not reply).</Alert>
              : <Alert severity="success">No ticket needed for this challenge.</Alert>}
            <TextField size="small" label="Message (optional)" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} multiline minRows={2} />
            <TextField size="small" label="Preferred ground (optional)" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
            <Stack direction="row" spacing={1}>
              <TextField size="small" type="date" label="Date" slotProps={{ inputLabel: { shrink: true } }} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} fullWidth />
              <TextField size="small" type="time" label="Time" slotProps={{ inputLabel: { shrink: true } }} value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} fullWidth />
            </Stack>
            <Typography variant="caption" color="text.secondary">They can accept or reject. When they accept, the match is scheduled straight away.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTarget(null)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={send} disabled={busy}>Send challenge</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!declineFor} onClose={() => setDeclineFor(null)} fullWidth maxWidth="xs">
        <DialogTitle>Reject challenge from {declineFor?.challenger_team_name}?</DialogTitle>
        <DialogContent>
          <TextField size="small" fullWidth label="Reason (optional)" value={declineReason} onChange={e => setDeclineReason(e.target.value)} sx={{ mt: 1 }} />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Rejecting ends this challenge; they can send a new one later.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeclineFor(null)}>Back</Button>
          <Button color="error" variant="contained" disabled={busy} onClick={async () => {
            const c = declineFor; if (!c) return
            await act(() => answerLadderChallenge(c.id, false, declineReason.trim()), 'Challenge rejected.', 'Could not reject.')
            setDeclineFor(null)
          }}>Reject</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
