import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Divider, Grid, Stack, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined'
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import SportsScoreOutlinedIcon from '@mui/icons-material/SportsScoreOutlined'
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi'
import SportsScoreIcon from '@mui/icons-material/SportsScore'
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getEvent, getTeams, getEventLeaderboard, getMatches, getTournaments, getTournamentSeries, getPointsTable, goLiveMatch, registerTeamToTournament } from '../../api/games'
import type { EventItem, TeamItem, MatchItem, TournamentItem, TournamentSeriesItem, TournamentStage, PointsTableRow } from '../../api/games'
import { useAuthStore } from '../../store/authStore'
import { sportMeta, statusColor } from './sportMeta'
import { CricketLadderHub } from './CricketLadderHub'
import { RegistrationChip, isIncomplete } from './RegistrationBanner'

// Same three stages the admin's Create Tournament flow picks from — shown
// here as cards so a member can drill into whichever one the admin has
// already filled in.
const STAGE_TILES: { key: TournamentStage; label: string; icon: typeof FlagOutlinedIcon; description: string }[] = [
  { key: 'initial_match', label: 'Initial Match', icon: FlagOutlinedIcon, description: 'League stage — every team plays; the points table decides who advances.' },
  { key: 'semi_final',    label: 'Semi Final',    icon: SportsKabaddiIcon, description: 'Top 4 from the Initial Match points table battle it out.' },
  { key: 'final',         label: 'Final',         icon: EmojiEventsIcon, description: 'The two Semi Final winners play for the title.' },
]

// One tournament fixture's full details — used whether a stage has just
// one (shown directly) or several (shown after picking a card).
const TournamentDetail: React.FC<{ t: TournamentItem }> = ({ t }) => (
  <Stack spacing={1.5}>
    <Typography variant="h6" sx={{ fontWeight: 700 }}>{t.name}</Typography>
    {t.description && <Typography color="text.secondary">{t.description}</Typography>}
    <Divider />
    {t.stage === 'initial_match' ? (
      // Initial Match tournaments only have a name + optional description
      // — no real date/venue/registration window is entered by the admin,
      // so show registration status instead.
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <HowToRegOutlinedIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
        <Typography variant="body2">
          {t.registered_teams_count === 2 ? `${t.team_a_name} vs ${t.team_b_name}`
            : t.registered_teams_count === 1 ? `${t.team_a_name} registered · waiting for a second team`
            : 'No teams registered yet'}
        </Typography>
      </Stack>
    ) : (
      <>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <CalendarMonthOutlinedIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
          <Typography variant="body2">{t.date} · {t.time}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <LocationOnOutlinedIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
          <Typography variant="body2">{t.venue}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <HowToRegOutlinedIcon sx={{ fontSize: 18, color: '#94a3b8' }} />
          <Typography variant="body2">Registration: {t.registration_open_date} → {t.registration_close_date}</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary">Max {t.max_teams} teams</Typography>
      </>
    )}
  </Stack>
)

function GenericGameDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const [event, setEvent] = useState<EventItem | null>(null)
  const [teams, setTeams] = useState<TeamItem[]>([])
  const [matches, setMatches] = useState<MatchItem[]>([])
  const [tournaments, setTournaments] = useState<TournamentItem[]>([])
  const [loading, setLoading] = useState(true)
  // Land straight on Initial Match's fixture cards (Demo1, Demo2, ...) —
  // no extra clicks to get from "View Event" to seeing which tournaments
  // exist and who's playing in each.
  const [openStage, setOpenStage] = useState<TournamentStage | null>('initial_match')
  // Inside a stage, each piece is behind its own button — Info / Matches /
  // Points Table — so only one shows at a time instead of one long scroll.
  const [stageView, setStageView] = useState<'info' | 'matches' | 'points'>('info')
  // A stage can have more than one Tournament fixture (e.g. Demo1, Demo2,
  // Demo3, Demo4 for 4 pairings) — shown as its own card grid, click one
  // to move inside and see just that fixture's details.
  const [openTournamentId, setOpenTournamentId] = useState<number | null>(null)
  const [pointsTable, setPointsTable] = useState<PointsTableRow[]>([])
  const [pointsLoading, setPointsLoading] = useState(false)
  const [semiQualifiers, setSemiQualifiers] = useState<PointsTableRow[]>([])
  // Tournament Series (e.g. "IPL") — same card-then-inside layer as the
  // admin app: pick a stage, then a series, then see what's inside it.
  const [seriesList, setSeriesList] = useState<TournamentSeriesItem[]>([])
  // Cricket: every Initial Match tournament created for this game, shown on
  // the Cricket page (loaded once up front, refreshed after joins).
  const [initialSeries, setInitialSeries] = useState<TournamentSeriesItem[]>([])
  const [openSeriesId, setOpenSeriesId] = useState<number | null>(null)
  const openSeries = seriesList.find(s => s.id === openSeriesId) ?? null
  const qc = useQueryClient()

  // Initial Match only — a team leader registers their own team directly
  // for a specific tournament (e.g. "T22"). No challenge/approval step:
  // first team in becomes Team A, second becomes Team B, and the match is
  // auto-created the moment the second team registers.
  const registerMut = useMutation({
    mutationFn: (vars: { tournamentId: number; teamId: number }) => registerTeamToTournament(vars.tournamentId, vars.teamId),
    onSuccess: async () => {
      toast.success('Team registered.')
      const [tournamentData, matchData] = await Promise.all([getTournaments(Number(id)), getMatches(Number(id))])
      setTournaments(tournamentData)
      setMatches(matchData)
      qc.invalidateQueries()
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Could not register this team.'),
  })

  useEffect(() => {
    if (!openStage || !id) { setSeriesList([]); return }
    getTournamentSeries(Number(id), openStage).then(setSeriesList).catch(() => setSeriesList([]))
  }, [openStage, id])

  useEffect(() => {
    if (!openStage || !id) { setPointsTable([]); return }
    setPointsLoading(true)
    getPointsTable(Number(id), openStage, openSeriesId ?? undefined)
      .then(res => setPointsTable(res.results))
      .catch(() => setPointsTable([]))
      .finally(() => setPointsLoading(false))
  }, [openStage, openSeriesId, id])

  // Who's actually in the Semi Final — the top 4 from Initial Match —
  // shown as the "4 team battle" even before any Semi Final match has
  // been played (so pointsTable above would otherwise look empty).
  // There's no direct link between a Semi Final series and the Initial
  // Match series that feeds it, so this matches by name convention
  // ("IPL" Semi Final series -> "IPL" Initial Match series).
  useEffect(() => {
    if (openStage !== 'semi_final' || !id || !openSeries) { setSemiQualifiers([]); return }
    getTournamentSeries(Number(id), 'initial_match')
      .then(list => list.find(s => s.name === openSeries.name.replace(/ — Semi Final$/, '')))
      .then(initialSeries => getPointsTable(Number(id), 'initial_match', initialSeries?.id))
      .then(res => setSemiQualifiers(res.results.filter(r => r.qualified)))
      .catch(() => setSemiQualifiers([]))
  }, [openStage, openSeries, id])

  // Re-fetches everything the Cricket page shows (teams, matches, match
  // slots, tournaments) — called after a team joins a match, goes live, etc.
  const reloadAll = useCallback(async () => {
    const [teamData, matchData, tournamentData, seriesData] = await Promise.all([
      getEventLeaderboard(Number(id)), getMatches(Number(id)), getTournaments(Number(id)),
      getTournamentSeries(Number(id), 'initial_match').catch(() => [] as TournamentSeriesItem[]),
    ])
    setTeams(teamData)
    setMatches(matchData)
    setTournaments(tournamentData)
    setInitialSeries(seriesData)
  }, [id])

  useEffect(() => {
    const load = async () => {
      try {
        const [eventData, teamData, matchData, tournamentData, seriesData] = await Promise.all([
          getEvent(Number(id)), getEventLeaderboard(Number(id)), getMatches(Number(id)), getTournaments(Number(id)),
          getTournamentSeries(Number(id), 'initial_match').catch(() => [] as TournamentSeriesItem[]),
        ])
        setEvent(eventData)
        setTeams(teamData)
        setMatches(matchData)
        setTournaments(tournamentData)
        setInitialSeries(seriesData)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
  if (!event) return <Typography sx={{ p: 4 }}>Event not found.</Typography>

  const meta = sportMeta(event.event_type)
  const Icon = meta.icon
  // "My team" is whichever team this user belongs to — as the leader OR as
  // any accepted member (Player/Substitute/Umpire/Score Card Mentor).
  // Checking team_leader alone missed every non-leader member, which wrongly
  // showed "Create Team" for people already on a team and let their own
  // team appear in their own "Challenge" list.
  const myTeam = user
    ? teams.find(t => t.team_leader === user.id || t.members?.some(m => m.user === user.id && m.status === 'accepted'))
    : undefined

  if (event.event_type === 'Cricket') {
    return (
      <CricketLadderHub
        event={event}
        myTeam={myTeam}
        isTeamLeader={!!myTeam && myTeam.team_leader === user?.id}
        reload={reloadAll}
      />
    )
  }

  // Most recently created tournament, if any — its date/venue/registration
  // details are the real ones entered by the admin, unlike the Event's own
  // placeholder fields.
  const tournament = tournaments[0] ?? null

  // Latest tournament fixture the admin has entered for a given stage
  // (Initial Match / Semi Final / Final) — tournaments come back newest
  // first, so the first match for that stage is the current one.
  const stageTournament = (stage: TournamentStage) => tournaments.find(t => t.stage === stage) ?? null

  const liveMatches = matches.filter(m => m.status === 'live')

  const infoCards = [
    { icon: LocationOnOutlinedIcon, label: 'Venue', value: tournament ? tournament.venue : event.venue },
    { icon: CalendarMonthOutlinedIcon, label: 'Date & Time', value: tournament ? `${tournament.date} · ${tournament.time}` : `${event.event_date} · ${event.event_time}` },
    { icon: HowToRegOutlinedIcon, label: 'Registration Window', value: tournament ? `${tournament.registration_open_date} → ${tournament.registration_close_date}` : `${event.registration_start_date} → ${event.registration_end_date}` },
  ]

  // Shared card grid used by Team Rankings and all three time-based
  // sections below, so rank/logo/W/L/Played/Points/status render identically.
  const renderTeamGrid = (list: TeamItem[]) => (
    list.length === 0 ? (
      <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>No teams to show here yet.</Typography>
    ) : (
      <Grid container spacing={2}>
        {list.map(team => {
          const points = team.wins * 3
          return (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={team.id}>
              <Box
                onClick={() => navigate(`/app/games/teams/${team.id}`)}
                sx={{
                  height: '100%',
                  border: team.id === myTeam?.id ? `2px solid ${meta.color}` : '1px solid #e2e8f0',
                  borderRadius: 2, p: 2, bgcolor: team.id === myTeam?.id ? `${meta.color}0d` : '#f8fafc', cursor: 'pointer',
                  transition: 'transform .1s, box-shadow .1s',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 20px rgba(15,23,42,0.10)' },
                }}
              >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.5 }}>
                  <Box sx={{
                    width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 14, flexShrink: 0,
                    bgcolor: team.rank === 1 ? '#facc15' : team.rank === 2 ? '#cbd5e1' : team.rank === 3 ? '#fb923c' : '#e2e8f0',
                    color: team.rank && team.rank <= 3 ? '#1e293b' : '#64748b',
                  }}>
                    {team.rank ?? '–'}
                  </Box>
                  <Avatar src={team.logo_url ?? undefined} sx={{ bgcolor: meta.color }}>{team.name.slice(0, 1)}</Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Typography sx={{ fontWeight: 700 }} noWrap>{team.name}</Typography>
                      {team.id === myTeam?.id && <Chip label="OURS" size="small" color="primary" />}
                    </Stack>
                    <Typography color="text.secondary" variant="body2" noWrap>
                      {team.current_members}/{team.max_members} players
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', mb: 1.5 }}>
                  <Stack sx={{ textAlign: 'center', flex: 1 }}>
                    <Typography variant="caption" color="text.secondary">W</Typography>
                    <Typography sx={{ fontWeight: 700, color: '#16a34a' }}>{team.wins}</Typography>
                  </Stack>
                  <Stack sx={{ textAlign: 'center', flex: 1 }}>
                    <Typography variant="caption" color="text.secondary">L</Typography>
                    <Typography sx={{ fontWeight: 700, color: '#dc2626' }}>{team.losses}</Typography>
                  </Stack>
                  <Stack sx={{ textAlign: 'center', flex: 1 }}>
                    <Typography variant="caption" color="text.secondary">Played</Typography>
                    <Typography sx={{ fontWeight: 700 }}>{team.matches_played}</Typography>
                  </Stack>
                  <Stack sx={{ textAlign: 'center', flex: 1 }}>
                    <Typography variant="caption" color="text.secondary">Points</Typography>
                    <Typography sx={{ fontWeight: 700, color: meta.color }}>{points}</Typography>
                  </Stack>
                </Stack>

                <Chip label={team.status_label || team.status} size="small" color={statusColor(team.status)} variant="outlined" />
              </Box>
            </Grid>
          )
        })}
      </Grid>
    )
  )

  // One row for a single match — used inside a stage's Matches list to
  // show it compactly whether it's still to play, live, or completed.
  const renderMatchRow = (m: MatchItem) => {
    const isCompleted = m.status === 'completed'
    const hasScores = m.team_a_score != null && m.team_b_score != null
    const aWins = hasScores && m.team_a_score! > m.team_b_score!
    const bWins = hasScores && m.team_b_score! > m.team_a_score!
    const winner = aWins ? m.team_a_name : bWins ? m.team_b_name : null
    return (
      <Box key={m.id} sx={{
        border: m.status === 'live' ? '1px solid #fca5a5' : '1px solid #e2e8f0',
        borderRadius: 2, p: 1.75, bgcolor: m.status === 'live' ? '#fef2f2' : '#f8fafc',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1,
      }}>
        <Stack>
          <Typography sx={{ fontWeight: 700 }}>
            {m.team_a_name} <Box component="span" sx={{ color: '#94a3b8', fontWeight: 500 }}>vs</Box> {m.team_b_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">{m.date} · {m.time} · {m.venue}</Typography>
          {m.status === 'live' && m.cricket?.active && m.cricket.innings?.[String(m.cricket.current_innings)] && (
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#dc2626', mt: 0.5 }}>
              {m.cricket.innings[String(m.cricket.current_innings)].score_string}
              {m.cricket.current_innings === 2 && m.cricket.target != null && ` · Target ${m.cricket.target}`}
            </Typography>
          )}
          {m.status === 'live' && !m.cricket?.active && hasScores && (
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#dc2626', mt: 0.5 }}>{m.team_a_score} — {m.team_b_score}</Typography>
          )}
          {isCompleted && (
            hasScores ? (
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {m.team_a_score} — {m.team_b_score}{winner && <> · <b>Winner:</b> {winner}</>}
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Final score not recorded.</Typography>
            )
          )}
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Chip
            label={m.status === 'live' ? 'LIVE' : m.status}
            size="small"
            variant={m.status === 'live' ? 'filled' : 'outlined'}
            sx={{ textTransform: 'capitalize', fontWeight: m.status === 'live' ? 800 : 500 }}
            color={m.status === 'cancelled' ? 'error' : m.status === 'live' ? 'error' : isCompleted ? 'success' : 'info'}
          />
          {m.can_manage && m.status === 'scheduled' && (
            <Button
              size="small" variant="outlined" color="error"
              onClick={async () => { try { await goLiveMatch(m.id); const fresh = await getMatches(event.id); setMatches(fresh) } catch (err: any) { console.error(err) } }}
            >
              Go Live
            </Button>
          )}
          {m.status === 'live' && (
            <Button
              size="small" variant="contained" color="error" startIcon={<SportsScoreIcon />}
              onClick={() => navigate(`/app/games/matches/${m.id}/live-score`)}
            >
              Live Score
            </Button>
          )}
        </Stack>
      </Box>
    )
  }

  return (
    <Box sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="lg">
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/app/games')} sx={{ mb: 2, color: '#475569' }}>Back to Games</Button>

        <Grid container spacing={3}>
          {/* ── Main content ─────────────────────────────────────────── */}
          <Grid size={{ xs: 12, md: 8 }}>
        <Stack spacing={3}>
          {/* Hero */}
          <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.10)' }}>
            <Box sx={{ background: `linear-gradient(135deg, ${meta.color}, #0f172a)`, color: 'white', p: { xs: 2.5, sm: 4 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }} spacing={2}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,0.18)' }}><Icon /></Avatar>
                  <Box>
                    <Chip label={event.event_type} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, mb: 0.5 }} />
                    <Typography variant="h4" sx={{ fontWeight: 800 }}>{event.name}</Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.85)', maxWidth: 480 }}>{event.description}</Typography>
                  </Box>
                </Stack>
                {myTeam ? (
                  <Button variant="contained" sx={{ bgcolor: 'white', color: meta.color, whiteSpace: 'nowrap', '&:hover': { bgcolor: '#f1f5f9' } }} onClick={() => navigate(`/app/games/teams/${myTeam.id}`)}>{isIncomplete(myTeam) ? 'Continue Registration' : 'View Details'}</Button>
                ) : (
                  <Button variant="contained" sx={{ bgcolor: 'white', color: meta.color, whiteSpace: 'nowrap', '&:hover': { bgcolor: '#f1f5f9' } }} onClick={() => navigate(`/app/games/${event.id}/create-team`)} disabled={event.status !== 'open'}>Create Team</Button>
                )}
              </Stack>
              <Stack direction="row" spacing={1} sx={{ mt: 2.5, flexWrap: 'wrap' }}>
                <Chip label={event.status} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: 'white', textTransform: 'capitalize' }} />
                <Chip label={`${meta.teamSize} players/team`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: 'white' }} />
                <Chip label={`${teams.length}/${event.max_teams} teams registered`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: 'white' }} />
              </Stack>
            </Box>
          </Card>

          {/* Live Matches — a horizontal ticker of whatever's live right now,
              Cricbuzz-style, so it's visible without scrolling to the full
              Match Schedule list below. */}
          {liveMatches.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <SportsScoreOutlinedIcon sx={{ fontSize: 18, color: '#dc2626' }} /> Live Matches
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ overflowX: 'auto', pb: 1 }}>
                {liveMatches.map(m => {
                  const nameFor = (teamId?: number | null) => (teamId === m.team_a ? m.team_a_name : teamId === m.team_b ? m.team_b_name : '')
                  const inns = m.cricket?.active ? m.cricket.innings?.[String(m.cricket.current_innings)] : undefined
                  const statusLine = inns
                    ? (inns.required_runs !== undefined && inns.required_runs > 0
                        ? `${nameFor(inns.batting_team)} need ${inns.required_runs} runs`
                        : `CRR ${inns.run_rate}`)
                    : (m.team_a_score != null && m.team_b_score != null ? 'In progress' : 'Just started')
                  return (
                    <Card
                      key={m.id}
                      onClick={() => navigate(`/app/games/matches/${m.id}/live-score`)}
                      sx={{
                        minWidth: 220, flexShrink: 0, cursor: 'pointer', borderRadius: 2.5,
                        border: '1px solid #fca5a5', bgcolor: '#fef2f2', transition: 'all .15s',
                        '&:hover': { boxShadow: '0 8px 20px rgba(220,38,38,0.15)' },
                      }}
                    >
                      <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.5 }}>
                          <Chip label="LIVE" size="small" color="error" sx={{ fontWeight: 800, height: 18, fontSize: 10 }} />
                          <Typography variant="caption" color="text.secondary" noWrap>{m.stage_display}</Typography>
                        </Stack>
                        {m.cricket?.active ? (
                          <>
                            {['1', '2'].map(k => m.cricket?.innings?.[k] && (
                              <Typography key={k} variant="body2" sx={{ fontWeight: k === String(m.cricket.current_innings) ? 800 : 500 }}>
                                {nameFor(m.cricket.innings[k].batting_team)} {m.cricket.innings[k].score_string}
                              </Typography>
                            ))}
                            {m.cricket.toss_text && (
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>🪙 {m.cricket.toss_text}</Typography>
                            )}
                          </>
                        ) : (
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{m.team_a_name} vs {m.team_b_name}</Typography>
                        )}
                        <Typography variant="caption" sx={{ color: '#dc2626', fontWeight: 600, display: 'block', mt: 0.5 }} noWrap>
                          {statusLine}
                        </Typography>
                      </CardContent>
                    </Card>
                  )
                })}
              </Stack>
            </Box>
          )}

          {/* Tournament Stages — same card-then-inside pattern as the admin's
              Create Tournament flow: pick a stage, move inside to see it. */}
          <Card sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
            <CardContent>
              {!openStage ? (
                <>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Tournament Stages</Typography>
                  <Grid container spacing={2}>
                    {STAGE_TILES.map(s => {
                      const t = stageTournament(s.key)
                      return (
                        <Grid size={{ xs: 12, sm: 4 }} key={s.key}>
                          <Box
                            onClick={() => { setOpenStage(s.key); setStageView('matches'); setOpenTournamentId(null); setOpenSeriesId(null) }}
                            sx={{
                              cursor: 'pointer', borderRadius: 2.5, p: 2, textAlign: 'center',
                              border: '1.5px solid #e2e8f0', transition: 'all .15s',
                              '&:hover': { borderColor: meta.color, bgcolor: `${meta.color}0c`, transform: 'translateY(-2px)' },
                            }}
                          >
                            <s.icon sx={{ fontSize: 30, color: meta.color, mb: 0.5 }} />
                            <Typography sx={{ fontWeight: 700 }}>{s.label}</Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {s.key === 'initial_match'
                                ? (() => {
                                    const count = tournaments.filter(x => x.stage === 'initial_match').length
                                    return count > 0 ? `${count} tournament${count !== 1 ? 's' : ''}` : 'Not created yet'
                                  })()
                                : t ? `${t.name} · ${t.date}` : 'Not scheduled yet'}
                            </Typography>
                          </Box>
                        </Grid>
                      )
                    })}
                  </Grid>
                </>
              ) : (() => {
                const s = STAGE_TILES.find(x => x.key === openStage)!

                // Step 1 inside a stage: pick a series (e.g. "IPL") —
                // nothing else shows until one's picked. Initial Match no
                // longer uses series at all — tournaments (T20, T22, IPL,
                // ...) are flat, so this step is skipped for that stage.
                if (!openSeriesId && openStage !== 'initial_match') {
                  return (
                    <>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
                        <Button size="small" onClick={() => setOpenStage(null)} sx={{ color: '#475569' }}>← Back to Stages</Button>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <s.icon sx={{ color: meta.color }} />
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>{event.event_type} — {s.label}</Typography>
                        </Stack>
                      </Stack>
                      {seriesList.length === 0 ? (
                        <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                          No {s.label.toLowerCase()} tournament has been created for this event yet.
                        </Typography>
                      ) : (
                        <Grid container spacing={2}>
                          {seriesList.map(series => (
                            <Grid size={{ xs: 12, sm: 6 }} key={series.id}>
                              <Box
                                onClick={() => { setOpenSeriesId(series.id); setStageView('matches'); setOpenTournamentId(null) }}
                                sx={{
                                  cursor: 'pointer', borderRadius: 2.5, p: 2, border: '1.5px solid #e2e8f0', transition: 'all .15s',
                                  '&:hover': { borderColor: meta.color, bgcolor: `${meta.color}0c`, transform: 'translateY(-2px)' },
                                }}
                              >
                                <Typography sx={{ fontWeight: 700 }}>{series.name}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {series.fixture_count} fixture{series.fixture_count !== 1 ? 's' : ''}{series.description ? ` · ${series.description}` : ''}
                                </Typography>
                              </Box>
                            </Grid>
                          ))}
                        </Grid>
                      )}
                    </>
                  )
                }

                const stageTournaments = tournaments.filter(t => t.stage === openStage && (openStage === 'initial_match' || t.series === openSeriesId))
                const openTournament = stageTournaments.find(t => t.id === openTournamentId) ?? null
                const stageMatches = matches.filter(mt => mt.stage === openStage && (openStage === 'initial_match' || mt.series === openSeriesId))
                const liveOrUpcoming = stageMatches.filter(mt => mt.status !== 'completed')
                const done = stageMatches.filter(mt => mt.status === 'completed')
                const VIEW_TABS: { key: typeof stageView; label: string }[] = [
                  { key: 'info', label: 'Tournament Info' },
                  { key: 'matches', label: `Matches (${stageMatches.length})` },
                  { key: 'points', label: 'Points Table' },
                ]
                return (
                  <>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
                      <Button size="small" onClick={() => openStage === 'initial_match' ? setOpenStage(null) : setOpenSeriesId(null)} sx={{ color: '#475569' }}>
                        ← Back to {openStage === 'initial_match' ? 'Stages' : s.label}
                      </Button>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <s.icon sx={{ color: meta.color }} />
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {openStage === 'initial_match' ? `${event.event_type} — ${s.label}` : `${openSeries?.name} — ${s.label}`}
                        </Typography>
                      </Stack>
                    </Stack>

                    {/* Info / Matches / Points Table — one button each, only
                        the picked one shows below. */}
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 3 }}>
                      {VIEW_TABS.map(v => (
                        <Button
                          key={v.key}
                          variant={stageView === v.key ? 'contained' : 'outlined'}
                          size="small"
                          onClick={() => setStageView(v.key)}
                          sx={stageView === v.key ? { bgcolor: meta.color, '&:hover': { bgcolor: meta.color } } : { borderColor: meta.color, color: meta.color }}
                        >
                          {v.label}
                        </Button>
                      ))}
                    </Stack>

                    {stageView === 'info' && (
                      stageTournaments.length === 0 ? (
                        <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                          No {s.label.toLowerCase()} tournament has been created for this event yet.
                        </Typography>
                      ) : stageTournaments.length === 1 ? (
                        <TournamentDetail t={stageTournaments[0]} />
                      ) : !openTournament ? (
                        <>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {stageTournaments.length} tournaments created for {s.label} — pick one to see its details.
                          </Typography>
                          <Grid container spacing={2}>
                            {stageTournaments.map(tour => (
                              <Grid size={{ xs: 12, sm: 6 }} key={tour.id}>
                                <Box
                                  onClick={() => setOpenTournamentId(tour.id)}
                                  sx={{
                                    cursor: 'pointer', borderRadius: 2.5, p: 2, border: '1.5px solid #e2e8f0', transition: 'all .15s',
                                    '&:hover': { borderColor: meta.color, bgcolor: `${meta.color}0c`, transform: 'translateY(-2px)' },
                                  }}
                                >
                                  <Typography sx={{ fontWeight: 700 }}>{tour.name}</Typography>
                                  {openStage === 'initial_match' ? (
                                    <Typography variant="body2" color="text.secondary">
                                      {tour.registered_teams_count === 2 ? `${tour.team_a_name} vs ${tour.team_b_name}`
                                        : tour.registered_teams_count === 1 ? `${tour.team_a_name} · waiting for opponent`
                                        : 'Waiting for teams to register'}
                                    </Typography>
                                  ) : (
                                    <Typography variant="body2" color="text.secondary">{tour.date} · {tour.venue}</Typography>
                                  )}
                                  <Chip
                                    label={openStage === 'initial_match' ? (tour.is_full ? 'Teams set' : `${tour.registered_teams_count ?? 0}/2 registered`) : `Max ${tour.max_teams} teams`}
                                    size="small" variant="outlined" sx={{ mt: 1 }}
                                  />
                                </Box>
                              </Grid>
                            ))}
                          </Grid>
                        </>
                      ) : (
                        <>
                          <Button size="small" onClick={() => setOpenTournamentId(null)} sx={{ color: '#475569', mb: 1.5 }}>← Back to Tournaments</Button>
                          <TournamentDetail t={openTournament} />
                          {(() => {
                            const fixtureMatches = stageMatches.filter(m => m.tournament === openTournament.id)
                            return (
                              <>
                                <Divider sx={{ my: 2.5 }} />
                                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                                  Matches for {openTournament.name} ({fixtureMatches.length})
                                </Typography>
                                {fixtureMatches.length === 0 ? (
                                  openStage === 'initial_match' ? (
                                    // Initial Match: no challenge/approval step — a team
                                    // leader just registers their own team directly for
                                    // this tournament. First team in becomes Team A,
                                    // second becomes Team B; the match is created the
                                    // moment the second team registers.
                                    <Box sx={{ border: '1.5px dashed #cbd5e1', borderRadius: 2.5, p: 3, textAlign: 'center' }}>
                                      <Typography sx={{ fontWeight: 700, mb: 2 }}>
                                        {openTournament.registered_teams_count ? 'Waiting for a second team' : 'No teams registered yet'}
                                      </Typography>
                                      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
                                        <Box sx={{ minWidth: 160, border: openTournament.team_a_name ? '1px solid #e2e8f0' : '1px dashed #cbd5e1', borderRadius: 2, p: 1.5 }}>
                                          <Typography variant="caption" color="text.secondary">Team A</Typography>
                                          <Typography sx={{ fontWeight: 700, color: openTournament.team_a_name ? undefined : '#94a3b8' }}>
                                            {openTournament.team_a_name ?? 'Awaiting registration'}
                                          </Typography>
                                        </Box>
                                        <Typography sx={{ fontWeight: 800, color: '#94a3b8' }}>VS</Typography>
                                        <Box sx={{ minWidth: 160, border: openTournament.team_b_name ? '1px solid #e2e8f0' : '1px dashed #cbd5e1', borderRadius: 2, p: 1.5 }}>
                                          <Typography variant="caption" color="text.secondary">Team B</Typography>
                                          <Typography sx={{ fontWeight: 700, color: openTournament.team_b_name ? undefined : '#94a3b8' }}>
                                            {openTournament.team_b_name ?? 'Awaiting registration'}
                                          </Typography>
                                        </Box>
                                      </Stack>
                                      {(() => {
                                        const alreadyIn = !!myTeam && (myTeam.id === openTournament.team_a || myTeam.id === openTournament.team_b)
                                        if (alreadyIn) {
                                          return (
                                            <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5 }}>
                                              Your team is registered — waiting for the other slot to fill.
                                            </Typography>
                                          )
                                        }
                                        return (
                                          <Button
                                            variant="contained" sx={{ mt: 2.5, bgcolor: meta.color, '&:hover': { bgcolor: meta.color, filter: 'brightness(0.92)' } }}
                                            disabled={registerMut.isPending}
                                            onClick={() => !myTeam
                                              ? navigate(`/app/games/${event.id}/create-team`)
                                              : isIncomplete(myTeam)
                                                ? navigate(`/app/games/teams/${myTeam.id}`)
                                                : registerMut.mutate({ tournamentId: openTournament.id, teamId: myTeam.id })}
                                          >
                                            {!myTeam ? 'Create Your Team First' : isIncomplete(myTeam) ? 'Continue Registration' : 'Register My Team'}
                                          </Button>
                                        )
                                      })()}
                                    </Box>
                                  ) : (
                                    <Box sx={{ border: '1.5px dashed #cbd5e1', borderRadius: 2.5, p: 3, textAlign: 'center' }}>
                                      <Typography sx={{ fontWeight: 700, mb: 2 }}>Set up this match</Typography>
                                      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
                                        <Box sx={{ minWidth: 160, border: '1px solid #e2e8f0', borderRadius: 2, p: 1.5 }}>
                                          <Typography variant="caption" color="text.secondary">Team 1</Typography>
                                          <Typography sx={{ fontWeight: 700 }}>{myTeam ? myTeam.name : 'Select Team 1'}</Typography>
                                        </Box>
                                        <Typography sx={{ fontWeight: 800, color: '#94a3b8' }}>VS</Typography>
                                        <Box sx={{ minWidth: 160, border: '1px dashed #cbd5e1', borderRadius: 2, p: 1.5 }}>
                                          <Typography variant="caption" color="text.secondary">Team 2</Typography>
                                          <Typography sx={{ fontWeight: 700, color: '#94a3b8' }}>Select Team 2</Typography>
                                        </Box>
                                      </Stack>
                                      <Button
                                        variant="contained" sx={{ mt: 2.5, bgcolor: meta.color, '&:hover': { bgcolor: meta.color, filter: 'brightness(0.92)' } }}
                                        onClick={() => !myTeam
                                          ? navigate(`/app/games/${event.id}/create-team`)
                                          : isIncomplete(myTeam)
                                            ? navigate(`/app/games/teams/${myTeam.id}`)
                                            : navigate(`/app/games/teams/${myTeam.id}/challenge?tournament=${openTournament.id}`)}
                                      >
                                        {!myTeam ? 'Create Your Team First' : isIncomplete(myTeam) ? 'Continue Registration' : 'Choose Team 2'}
                                      </Button>
                                    </Box>
                                  )
                                ) : (
                                  <Stack spacing={1.25}>{fixtureMatches.map(renderMatchRow)}</Stack>
                                )}
                              </>
                            )
                          })()}
                        </>
                      )
                    )}

                    {stageView === 'matches' && (
                      stageMatches.length === 0 ? (
                        <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                          {openStage === 'initial_match'
                            ? 'No Initial Match matches yet — they appear here once both teams have registered for a tournament.'
                            : `No ${s.label.toLowerCase()} matches yet — they appear here once a challenge is accepted, or once the admin sets this stage up.`}
                        </Typography>
                      ) : (
                        <Stack spacing={1.25}>
                          {liveOrUpcoming.map(renderMatchRow)}
                          {done.map(renderMatchRow)}
                        </Stack>
                      )
                    )}

                    {stageView === 'points' && (
                      <>
                        {openStage === 'semi_final' && semiQualifiers.length > 0 && pointsTable.every(r => r.played === 0) && (
                          <Box sx={{ mb: 2.5, border: '1px solid #bae6fd', bgcolor: '#f0f9ff', borderRadius: 2, p: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0369a1', mb: 1 }}>
                              Semi Final — 4 Team Battle (qualified from Initial Match)
                            </Typography>
                            <Grid container spacing={1}>
                              {semiQualifiers.map(q => (
                                <Grid size={{ xs: 12, sm: 6 }} key={q.team}>
                                  <Stack direction="row" sx={{ justifyContent: 'space-between', bgcolor: 'white', border: '1px solid #e0f2fe', borderRadius: 1.5, px: 1.5, py: 1 }}>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>#{q.rank} {q.team_name}</Typography>
                                    <Typography variant="caption" color="text.secondary">{q.points} pts</Typography>
                                  </Stack>
                                </Grid>
                              ))}
                            </Grid>
                          </Box>
                        )}

                        {pointsLoading ? (
                          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={22} /></Box>
                        ) : pointsTable.length === 0 ? (
                          <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                            No completed {s.label.toLowerCase()} matches yet.
                          </Typography>
                        ) : (
                          <Box sx={{ overflowX: 'auto' }}>
                            <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                              <Box component="thead">
                                <Box component="tr" sx={{ textAlign: 'left', color: '#64748b' }}>
                                  <Box component="th" sx={{ py: 1, px: 1 }}>#</Box>
                                  <Box component="th" sx={{ py: 1, px: 1 }}>Team</Box>
                                  <Box component="th" sx={{ py: 1, px: 1, textAlign: 'center' }}>P</Box>
                                  <Box component="th" sx={{ py: 1, px: 1, textAlign: 'center' }}>W</Box>
                                  <Box component="th" sx={{ py: 1, px: 1, textAlign: 'center' }}>L</Box>
                                  {event.event_type === 'Cricket' && <Box component="th" sx={{ py: 1, px: 1, textAlign: 'center' }}>NRR</Box>}
                                  <Box component="th" sx={{ py: 1, px: 1, textAlign: 'center' }}>Pts</Box>
                                </Box>
                              </Box>
                              <Box component="tbody">
                                {pointsTable.map(row => (
                                  <Box component="tr" key={row.team} sx={{ borderTop: '1px solid #e2e8f0', bgcolor: row.qualified ? '#f0fdf4' : undefined }}>
                                    <Box component="td" sx={{ py: 1, px: 1 }}>{row.rank}</Box>
                                    <Box component="td" sx={{ py: 1, px: 1, fontWeight: 600 }}>
                                      {row.team_name}
                                      {row.qualified && <Chip label="Qualified" size="small" color="success" sx={{ ml: 1, height: 18, fontSize: 11 }} />}
                                    </Box>
                                    <Box component="td" sx={{ py: 1, px: 1, textAlign: 'center' }}>{row.played}</Box>
                                    <Box component="td" sx={{ py: 1, px: 1, textAlign: 'center' }}>{row.won}</Box>
                                    <Box component="td" sx={{ py: 1, px: 1, textAlign: 'center' }}>{row.lost}</Box>
                                    {event.event_type === 'Cricket' && (
                                      <Box component="td" sx={{ py: 1, px: 1, textAlign: 'center' }}>
                                        {row.nrr != null ? `${row.nrr > 0 ? '+' : ''}${row.nrr.toFixed(3)}` : '—'}
                                      </Box>
                                    )}
                                    <Box component="td" sx={{ py: 1, px: 1, textAlign: 'center', fontWeight: 700 }}>{row.points}</Box>
                                  </Box>
                                ))}
                              </Box>
                            </Box>
                          </Box>
                        )}
                        {openStage === 'initial_match' && pointsTable.some(r => r.qualified) && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                            Top 4 teams qualify for the Semi Final.
                          </Typography>
                        )}
                      </>
                    )}
                  </>
                )
              })()}
            </CardContent>
          </Card>
          {/* Info cards */}
          <Grid container spacing={2}>
            {infoCards.map(c => (
              <Grid size={{ xs: 12, md: 4 }} key={c.label}>
                <Card sx={{ borderRadius: 3, height: '100%', boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
                  <CardContent>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 0.5 }}>
                      <c.icon sx={{ color: meta.color }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b' }}>{c.label}</Typography>
                    </Stack>
                    <Typography sx={{ fontWeight: 600 }}>{c.value}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>


          {/* Team Rankings — overall standings across the whole event */}
          <Card sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
                <EmojiEventsIcon sx={{ color: meta.color }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Team Rankings ({teams.length})</Typography>
              </Stack>
              {renderTeamGrid(teams)}
            </CardContent>
          </Card>

        </Stack>
          </Grid>

          {/* ── Sidebar ──────────────────────────────────────────────── */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack spacing={3} sx={{ position: { md: 'sticky' }, top: { md: 16 } }}>
              {myTeam && (
                <Card sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
                  <CardContent>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1 }}>Your Team</Typography>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.5 }}>
                      <Avatar src={myTeam.logo_url ?? undefined} sx={{ bgcolor: meta.color }}>{myTeam.name.slice(0, 1)}</Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700 }} noWrap>{myTeam.name}</Typography>
                        {isIncomplete(myTeam)
                          ? <Typography variant="body2" color="text.secondary">{myTeam.registration_progress?.members_added ?? 0}/{myTeam.registration_progress?.members_required ?? 15} members added</Typography>
                          : <Typography variant="body2" color="text.secondary">{myTeam.current_members}/{myTeam.max_members} players</Typography>}
                      </Box>
                      <Box sx={{ ml: 'auto' }}><RegistrationChip team={myTeam} /></Box>
                    </Stack>
                    {isIncomplete(myTeam)
                      ? <Button fullWidth variant="contained" color="warning" onClick={() => navigate(`/app/games/teams/${myTeam.id}`)}>Continue Registration</Button>
                      : <Button fullWidth variant="outlined" onClick={() => navigate(`/app/games/teams/${myTeam.id}`)}>Manage Team</Button>}
                  </CardContent>
                </Card>
              )}

              {/* Team Challenge — completed squads other teams can challenge */}
              <Card sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
                <CardContent>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                    <SportsKabaddiIcon sx={{ color: meta.color }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Team Challenge</Typography>
                  </Stack>

                  {!myTeam ? (
                    <Typography color="text.secondary" variant="body2">
                      Create a team and fill your squad to challenge other completed teams here.
                    </Typography>
                  ) : isIncomplete(myTeam) ? (
                    <Typography color="text.secondary" variant="body2">
                      Your registration is incomplete. Add all 15 members and submit it to unlock challenges.
                    </Typography>
                  ) : myTeam.current_members < myTeam.max_members ? (
                    <Typography color="text.secondary" variant="body2">
                      Your squad must be full (all invites accepted) before you can challenge another team.
                    </Typography>
                  ) : null}

                  {(() => {
                    const readyOpponents = teams.filter(t => t.id !== myTeam?.id && !isIncomplete(t) && t.current_members >= t.max_members)
                    if (readyOpponents.length === 0) {
                      return (
                        <Typography color="text.secondary" variant="body2" sx={{ mt: myTeam ? 1.5 : 0 }}>
                          No completed teams to challenge yet — teams appear here once their full squad is accepted.
                        </Typography>
                      )
                    }
                    const myTeamReady = !!myTeam && myTeam.current_members >= myTeam.max_members
                    return (
                      <Stack spacing={1.25} sx={{ mt: 1.5 }}>
                        {readyOpponents.map(o => (
                          <Box key={o.id} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 1.25, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                              <Avatar src={o.logo_url ?? undefined} sx={{ width: 32, height: 32, bgcolor: meta.color, fontSize: 14 }}>{o.name.slice(0, 1)}</Avatar>
                              <Box sx={{ minWidth: 0 }}>
                                <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{o.name}</Typography>
                                <Typography variant="caption" color="text.secondary">{o.wins}W - {o.losses}L</Typography>
                              </Box>
                            </Stack>
                            <Button
                              size="small" variant="contained"
                              disabled={!myTeamReady}
                              onClick={() => navigate(`/app/games/teams/${myTeam!.id}/challenge?opponent=${o.id}`)}
                              sx={{ bgcolor: meta.color, whiteSpace: 'nowrap', '&:hover': { bgcolor: meta.color, filter: 'brightness(0.92)' } }}
                            >
                              Challenge
                            </Button>
                          </Box>
                        ))}
                      </Stack>
                    )
                  })()}
                </CardContent>
              </Card>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}


// Cricket is a points ladder: it only needs the event and the user's OWN team, never every team and
// match of the game (that made the page crawl once many teams existed). The hub loads the rest itself.
function CricketGamePage() {
  const { id } = useParams()
  const user = useAuthStore(s => s.user)
  const [event, setEvent] = useState<EventItem | null>(null)
  const [myTeam, setMyTeam] = useState<TeamItem | undefined>(undefined)
  const [loading, setLoading] = useState(true)

  const loadTeam = useCallback(async () => {
    const mine = await getTeams(Number(id), null, true).catch(() => [] as TeamItem[])
    setMyTeam(mine[0])
  }, [id])

  useEffect(() => {
    let live = true
    Promise.all([getEvent(Number(id)), loadTeam()])
      .then(([e]) => live && setEvent(e))
      .catch(console.error)
      .finally(() => live && setLoading(false))
    return () => { live = false }
  }, [id, loadTeam])

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
  if (!event) return <Typography sx={{ p: 4 }}>Event not found.</Typography>
  return (
    <CricketLadderHub event={event} myTeam={myTeam} isTeamLeader={!!myTeam && myTeam.team_leader === user?.id} reload={loadTeam} />
  )
}

export function GameDetailPage() {
  const { id } = useParams()
  // One tiny request decides which page to show; Cricket never loads the heavy lists below.
  const [type, setType] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    getEvent(Number(id)).then(e => live && setType(e.event_type)).catch(() => live && setType(''))
    return () => { live = false }
  }, [id])
  if (type === null) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
  return type === 'Cricket' ? <CricketGamePage /> : <GenericGameDetailPage />
}
