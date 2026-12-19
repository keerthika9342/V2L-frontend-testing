import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Dialog,
  DialogActions, DialogContent, DialogTitle, Divider,
  Grid, MenuItem, Stack, TextField, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SportsScoreIcon from '@mui/icons-material/SportsScore'
import SportsCricketIcon from '@mui/icons-material/SportsCricket'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import toast from 'react-hot-toast'
import {
  getMatch, updateMatchScore, completeMatch, goLiveMatch,
  initCricketScoring, scoreBall, editBall, undoBall, endInnings, startNextInnings, WICKET_TYPES, getTeam,
} from '../../api/games'
import type { MatchItem, BallEvent, BallHistoryEntry, InningsSummary, TeamMemberItem } from '../../api/games'
import { sportMeta } from './sportMeta'
import { Scoreboard, OverTracker, CreaseCards, ScorerPad, ballOutcomeText, groupBallsByOver } from './LiveScoreParts'

// Buttons reused by the "Edit a past ball" pop-up (the live scoring pad itself is in LiveScoreParts.tsx).
const RUN_BUTTONS: { event: BallEvent; label: string; color: string }[] = [
  { event: '0', label: '0', color: '#64748b' },
  { event: '1', label: '1', color: '#0ea5e9' },
  { event: '2', label: '2', color: '#0ea5e9' },
  { event: '3', label: '3', color: '#0ea5e9' },
  { event: '4', label: '4', color: '#16a34a' },
  { event: '6', label: '6', color: '#7c3aed' },
]
const EXTRA_BUTTONS: { event: BallEvent; label: string }[] = [
  { event: 'wd', label: 'Wide' },
  { event: 'nb', label: 'No Ball' },
  { event: 'b', label: 'Bye' },
  { event: 'lb', label: 'Leg Bye' },
]

// The only levels a scorer can pick (same names the backend and the ladder use).
const TOURNAMENT_LEVELS = ['Village Level', 'Taluk Level', 'Revenue Division Level', 'District Level'] as const
// A string, not the union: a match may carry a level fixed by the admin / ladder (older ones can be any text).
type TournamentLevel = string

// Plain-words help shown in the wicket pop-up (the values sent to the backend are still the WICKET_TYPES names).
const WICKET_HELP: Record<string, string> = {
  Bowled: 'The ball hit the stumps',
  Caught: 'A fielder caught the ball',
  LBW: 'The ball hit the batter\'s leg in front of the stumps',
  'Run Out': 'The stumps were hit while the batter was running',
  Stumped: 'The wicket-keeper knocked the bails off',
  'Hit Wicket': 'The batter hit their own stumps',
  Other: 'Any other way of getting out',
}

// Live Score uses the photo persisted on the existing registered TeamMember.
// If that player has no uploaded squad photo, MUI Avatar shows initials.
// No separate Live Score photo source or random image is introduced.
const livePlayerPhoto = (member?: TeamMemberItem | null) =>
  member?.profile_photo_url || undefined

const ExtrasBreakdown = ({ innings }: { innings: InningsSummary }) => (
  <Box sx={{ mt: 2 }}>
    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#64748b', mb: 1 }}>EXTRAS</Typography>
    <Grid container spacing={1}>
      {[
        ['Wide', innings.extras.wd],
        ['No Ball', innings.extras.nb],
        ['Bye', innings.extras.b],
        ['Leg Bye', innings.extras.lb],
        ['Total Extras', innings.total_extras],
      ].map(([label, value]) => (
        <Grid size={{ xs: 6, sm: label === 'Total Extras' ? 4 : 2 }} key={String(label)}>
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
            <Typography sx={{ fontWeight: 900 }}>{value}</Typography>
          </Box>
        </Grid>
      ))}
    </Grid>
  </Box>
)

export function LiveScorePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [match, setMatch] = useState<MatchItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [teamARoster, setTeamARoster] = useState<TeamMemberItem[]>([])
  const [teamBRoster, setTeamBRoster] = useState<TeamMemberItem[]>([])

  // Manual score fallback (non-cricket sports, or a quick correction).
  const [scoreA, setScoreA] = useState('')
  const [scoreB, setScoreB] = useState('')

  // "Start scoring" / "start 2nd innings" form fields.
  // Toss: who won it and what they chose. The batting side is *derived* from
  // these two (see battingTeam below) — the scorer never picks it directly.
  const [tossWinner, setTossWinner] = useState<number | ''>('')
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl' | ''>('')
  const [striker, setStriker] = useState<number | ''>('')
  const [nonStriker, setNonStriker] = useState<number | ''>('')
  const [bowler, setBowler] = useState<number | ''>('')
  const [maxOvers, setMaxOvers] = useState<number | ''>('')
  const [tournamentLevel, setTournamentLevel] = useState<TournamentLevel | ''>('')
  // Four choices; a level already fixed for this match is shown (locked) even if it is an older value.
  const levelOptions: string[] = match?.config_level && !(TOURNAMENT_LEVELS as readonly string[]).includes(match.config_level)
    ? [...TOURNAMENT_LEVELS, match.config_level] : [...TOURNAMENT_LEVELS]
  // Overs / level assigned by the Admin on the tournament — prefilled and locked.
  useEffect(() => {
    if (match?.config_overs) setMaxOvers(match.config_overs)
    if (match?.config_level) setTournamentLevel(match.config_level)
  }, [match?.config_overs, match?.config_level])

  // Editable-on-the-fly current players for whichever innings is live.
  const [editBowler, setEditBowler] = useState<number | ''>('')

  // Pending "who's out" / "next batsman" prompt after a Wicket ball.
  const [awaitingNextBatsman, setAwaitingNextBatsman] = useState(false)
  const [outBatsman, setOutBatsman] = useState<number | ''>('')
  const [nextBatsman, setNextBatsman] = useState<number | ''>('')
  const [wicketType, setWicketType] = useState('')

  // Edit a specific past ball (Ball History → [Edit]) — identified by its
  // index within the current innings, not just "the last one" (that's
  // Undo). Reuses the same run/extra/wicket buttons as live scoring.
  const [editTarget, setEditTarget] = useState<{ index: number; ball: BallHistoryEntry } | null>(null)
  const [editOutBatsman, setEditOutBatsman] = useState<number | ''>('')
  const [editWicketType, setEditWicketType] = useState('')
  const [editNewBatsman, setEditNewBatsman] = useState<number | ''>('')

  // "End 1st Innings" / "End Innings" asks for confirmation first.
  const [confirmEndInnings, setConfirmEndInnings] = useState(false)

  const load = () => {
    getMatch(Number(id))
      .then(async m => {
        const [teamA, teamB] = await Promise.all([getTeam(m.team_a), getTeam(m.team_b)])
        setTeamARoster((teamA.members ?? []).filter(x => x.status === 'accepted'))
        setTeamBRoster((teamB.members ?? []).filter(x => x.status === 'accepted'))
        setMatch(m)
        setScoreA(m.team_a_score != null ? String(m.team_a_score) : '')
        setScoreB(m.team_b_score != null ? String(m.team_b_score) : '')
        const current = m.cricket?.active ? m.cricket.innings?.[String(m.cricket.current_innings)] : undefined
        if (current) {
          setEditBowler(current.bowler_id ?? '')
          setOutBatsman(current.striker_id ?? '')
        }
      })
      .catch(err => { console.error(err); toast.error('Could not load this match.') })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  // Read-only viewers receive the same live feed without scorer controls.
  // Scorers already get the updated match payload immediately after every
  // scoring request, so polling is only needed for normal viewers.
  useEffect(() => {
    if (!match || match.status !== 'live' || match.can_manage) return
    const timer = window.setInterval(() => {
      getMatch(Number(id)).then(setMatch).catch(() => undefined)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [id, match?.status, match?.can_manage])

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
  if (!match) return <Typography sx={{ p: 4 }}>Match not found.</Typography>

  const meta = sportMeta('')
  const canManage = !!match.can_manage
  const isDone = match.status === 'completed' || match.status === 'cancelled'
  const cricketActive = !!match.cricket?.active
  const currentKey = match.cricket?.current_innings ? String(match.cricket.current_innings) : '1'
  const currentInnings = match.cricket?.innings?.[currentKey]
  const firstInnings = match.cricket?.innings?.['1']
  const teamName = (teamId?: number | null) =>
    teamId === match.team_a ? match.team_a_name : teamId === match.team_b ? match.team_b_name : '—'
  const rosterFor = (teamId?: number | null) => teamId === match.team_a ? teamARoster : teamId === match.team_b ? teamBRoster : []
  const playingPlayers = (teamId?: number | null) => rosterFor(teamId).filter(m => m.member_type === 'player')
  const battingPlayers = playingPlayers(currentInnings?.batting_team)
  const eligibleBowlersFor = (teamId?: number | null) => playingPlayers(teamId).filter(p => p.position === 'Bowler' || p.position === 'All-Rounder')
  const bowlingPlayers = eligibleBowlersFor(currentInnings?.bowling_team)

  // Registered TeamMember.id is the identity used by Live Score. Name lookup
  // is retained only as a read-only fallback for pre-id historical scorecards.
  const memberFor = (teamId: number | undefined | null, playerId?: number | null, name?: string | null) => {
    const roster = rosterFor(teamId)
    if (playerId != null) {
      const byId = roster.find(m => m.id === Number(playerId))
      if (byId) return byId
    }
    return name ? roster.find(m => m.user_name === name) : undefined
  }
  const batterStatFor = (member?: TeamMemberItem, fallbackName?: string | null) => {
    if (!currentInnings) return undefined
    if (member) {
      const byId = currentInnings.batter_stats?.find(s => s.player_id === member.id)
      if (byId) return byId
    }
    return fallbackName ? currentInnings.batsmen?.[fallbackName] : undefined
  }
  const bowlerStatFor = (member?: TeamMemberItem, fallbackName?: string | null) => {
    if (!currentInnings) return undefined
    if (member) {
      const byId = currentInnings.bowler_stats?.find(s => s.player_id === member.id)
      if (byId) return byId
    }
    return fallbackName ? currentInnings.bowlers?.[fallbackName] : undefined
  }

  const eligibleNewBatsmen = battingPlayers.filter(member => {
    if (member.id === currentInnings?.striker_id || member.id === currentInnings?.non_striker_id) return false
    // A replacement must be a registered XI player who has not entered this innings.
    return !batterStatFor(member, member.user_name)
  })

  // Reconstruct the active pair immediately before any historical delivery.
  // This mirrors the backend replay rules so Edit only offers players who were
  // actually eligible at that point in the innings. TeamMember.id remains the
  // identity; names are only a legacy lookup for old scorecards.
  const stateBeforeHistoryIndex = (index: number) => {
    if (!currentInnings) return { strikerId: undefined as number | undefined, nonStrikerId: undefined as number | undefined, battedIds: new Set<number>(), wickets: 0 }
    const resolveId = (id?: number | null, name?: string | null) => id ?? memberFor(currentInnings.batting_team, undefined, name)?.id
    let strikerId = resolveId(currentInnings.opening_striker_id, currentInnings.opening_striker)
    let nonStrikerId = resolveId(currentInnings.opening_non_striker_id, currentInnings.opening_non_striker)
    const battedIds = new Set<number>()
    if (strikerId != null) battedIds.add(strikerId)
    if (nonStrikerId != null) battedIds.add(nonStrikerId)
    let legalBalls = 0
    let wickets = 0

    for (const ball of currentInnings.history.slice(0, index)) {
      const recordedBatterId = resolveId(ball.batsman_id, ball.batsman)
      if (recordedBatterId != null) battedIds.add(recordedBatterId)

      if (ball.wicket) {
        wickets += 1
        const outId = resolveId(ball.out_batsman_id, ball.out_batsman) ?? strikerId
        const incomingId = resolveId(ball.new_batsman_id, ball.new_batsman)
        if (incomingId != null) {
          battedIds.add(incomingId)
          if (outId != null && outId === nonStrikerId) nonStrikerId = incomingId
          else strikerId = incomingId
        }
      } else if (['1', '3', 'b', 'lb'].includes(ball.event)) {
        ;[strikerId, nonStrikerId] = [nonStrikerId, strikerId]
      }

      if (ball.legal) {
        legalBalls += 1
        if (legalBalls % 6 === 0) {
          ;[strikerId, nonStrikerId] = [nonStrikerId, strikerId]
        }
      }
    }
    return { strikerId, nonStrikerId, battedIds, wickets }
  }

  const editHistoricalState = editTarget ? stateBeforeHistoryIndex(editTarget.index) : null
  const editOutCandidates = editHistoricalState
    ? [editHistoricalState.strikerId, editHistoricalState.nonStrikerId]
        .filter((value, pos, all): value is number => value != null && all.indexOf(value) === pos)
        .filter(id => editWicketType === 'Run Out' || editWicketType === 'Other' || id === editHistoricalState.strikerId)
        .map(id => memberFor(currentInnings?.batting_team, id))
        .filter((member): member is TeamMemberItem => Boolean(member))
    : []
  const editEligibleNewBatsmen = editHistoricalState
    ? playingPlayers(currentInnings?.batting_team).filter(member =>
        member.id !== editHistoricalState.strikerId
        && member.id !== editHistoricalState.nonStrikerId
        && !editHistoricalState.battedIds.has(member.id)
      )
    : []

  const strikerMember = memberFor(currentInnings?.batting_team, currentInnings?.striker_id, currentInnings?.striker)
  const nonStrikerMember = memberFor(currentInnings?.batting_team, currentInnings?.non_striker_id, currentInnings?.non_striker)
  const displayedBowlerId = currentInnings?.awaiting_bowler && editBowler && editBowler !== currentInnings.bowler_id
    ? Number(editBowler)
    : currentInnings?.bowler_id
  const bowlerMember = memberFor(currentInnings?.bowling_team, displayedBowlerId, currentInnings?.bowler)
  const displayedBowlerName = bowlerMember?.user_name || currentInnings?.bowler
  // Toss winner + "bat" => winner bats first; "bowl" => the other team bats first.
  const otherTeam = (teamId: number) => (teamId === match.team_a ? match.team_b : match.team_a)
  const battingTeam: number | '' = tossWinner === '' || !tossDecision
    ? ''
    : tossDecision === 'bat' ? tossWinner : otherTeam(tossWinner)
  const changeToss = (winner: number | '', decision: 'bat' | 'bowl' | '') => {
    // The opening lineup belongs to whichever team ends up batting/bowling,
    // so any change to the toss clears it to avoid a stale cross-team pick.
    setTossWinner(winner); setTossDecision(decision)
    setStriker(''); setNonStriker(''); setBowler('')
  }
  const selectedStrikerMember = memberFor(battingTeam || undefined, striker === '' ? undefined : Number(striker))
  const selectedNonStrikerMember = memberFor(battingTeam || undefined, nonStriker === '' ? undefined : Number(nonStriker))
  const selectedBowlerTeam = battingTeam ? (battingTeam === match.team_a ? match.team_b : match.team_a) : undefined
  const selectedBowlerMember = memberFor(selectedBowlerTeam, bowler === '' ? undefined : Number(bowler))
  const strikerStat = batterStatFor(strikerMember, currentInnings?.striker)
  const nonStrikerStat = batterStatFor(nonStrikerMember, currentInnings?.non_striker)
  const currentBowlerStat = bowlerStatFor(bowlerMember, displayedBowlerName)
  const latestOverNumber = currentInnings?.history.length
    ? currentInnings.history[currentInnings.history.length - 1].over_ball.split('.')[0]
    : null
  const currentOverBalls = latestOverNumber == null
    ? []
    : (currentInnings?.history ?? []).filter(b => b.over_ball.startsWith(`${latestOverNumber}.`))
  const groupedCurrentHistory = groupBallsByOver(currentInnings?.history ?? [])
  const tournamentName = match.tournament_name || match.event_name

  // Scoring pad state: the buttons stay locked while a wicket pop-up is open or the next bowler is still to be chosen.
  const awaitingBowlerPick = !!currentInnings?.awaiting_bowler && (!editBowler || editBowler === currentInnings.bowler_id)
  const padLocked = busy || awaitingNextBatsman || awaitingBowlerPick
  const padLockReason = awaitingNextBatsman
    ? 'Finish the wicket details in the pop-up window to continue.'
    : awaitingBowlerPick ? 'The over is finished. Choose the next bowler above, then keep scoring.' : undefined
  const lastBall = currentInnings?.history.length ? currentInnings.history[currentInnings.history.length - 1] : undefined
  const liveBoardVisible = !isDone && cricketActive && !!currentInnings && !currentInnings.completed

  const playerOption = (p: TeamMemberItem) => (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <Avatar src={livePlayerPhoto(p)} alt={p.user_name} sx={{ width: 30, height: 30 }}>
        {p.user_name?.charAt(0)?.toUpperCase()}
      </Avatar>
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{p.user_name}</Typography>
        <Typography variant="caption" color="text.secondary">{p.position || 'Player'}</Typography>
      </Box>
    </Stack>
  )

  const refresh = (m: MatchItem) => {
    setMatch(m)
    const current = m.cricket?.active ? m.cricket.innings?.[String(m.cricket.current_innings)] : undefined
    if (current) {
      setEditBowler(current.bowler_id ?? '')
      setOutBatsman(current.striker_id ?? '')
    }
  }

  const runAction = async (fn: () => Promise<MatchItem>, successMsg?: string) => {
    setBusy(true)
    try {
      const updated = await fn()
      refresh(updated)
      if (successMsg) toast.success(successMsg)
      return updated
    } catch (err: any) {
      const data = err?.response?.data
      const detail = typeof data?.detail === 'string'
        ? data.detail
        : data && typeof data === 'object'
          ? Object.values(data).flat().map(String).join(' ')
          : ''
      toast.error(detail || 'Something went wrong.')
      return null
    } finally {
      setBusy(false)
    }
  }

  const startMatch = () => {
    runAction(() => goLiveMatch(match.id), 'Match started.')
  }

  const startScoring = () => {
    if (tossWinner === '') {
      toast.error('Select which team won the toss.')
      return
    }
    if (!tossDecision) {
      toast.error('Select whether the toss winner chose to bat or bowl.')
      return
    }
    if (!battingTeam || striker === '' || nonStriker === '' || bowler === '') {
      toast.error('Select the striker, non-striker, and bowler.')
      return
    }
    if (!maxOvers || maxOvers < 1 || maxOvers > 100) {
      toast.error('Enter the configured overs for this match (1–100).')
      return
    }
    if (!tournamentLevel) {
      toast.error('Select the tournament level.')
      return
    }
    runAction(() => initCricketScoring(match.id, {
      toss_winner: Number(tossWinner),
      toss_decision: tossDecision,
      striker_id: Number(striker),
      striker: selectedStrikerMember?.user_name,
      non_striker_id: Number(nonStriker),
      non_striker: selectedNonStrikerMember?.user_name,
      bowler_id: Number(bowler),
      bowler: selectedBowlerMember?.user_name,
      max_overs: Number(maxOvers),
      tournament_level: tournamentLevel,
    }), 'Scoring started.').then(ok => { if (ok) { setStriker(''); setNonStriker(''); setBowler(''); setTossWinner(''); setTossDecision('') } })
  }

  const hitBall = (event: BallEvent) => {
    if (event === 'w') {
      setAwaitingNextBatsman(true)
      return
    }
    // The scorecard already owns the authoritative current striker/bowler.
    // Sending those ids again on every delivery can reject an older in-progress
    // scorecard whose legacy id no longer matches TeamMember.id. Only send a
    // bowler when an over has actually completed and a new bowler was selected.
    const selectedNextBowler = currentInnings?.awaiting_bowler && editBowler
      ? memberFor(currentInnings.bowling_team, Number(editBowler))
      : undefined
    runAction(() => scoreBall(match.id, {
      event,
      ...(selectedNextBowler ? {
        bowler_id: selectedNextBowler.id,
        bowler: selectedNextBowler.user_name,
      } : {}),
    }))
  }

  const confirmWicket = () => {
    if ((currentInnings?.wickets ?? 0) < 9 && !nextBatsman) {
      toast.error("Select the new batsman to continue.")
      return
    }
    if (!wicketType) { toast.error('Select the wicket type.'); return }
    const incoming = nextBatsman
    const dismissedMember = memberFor(
      currentInnings?.batting_team,
      (outBatsman || currentInnings?.striker_id || undefined) as number | undefined,
      currentInnings?.striker,
    )
    const incomingMember = incoming === ''
      ? undefined
      : memberFor(currentInnings?.batting_team, Number(incoming))
    const selectedNextBowler = currentInnings?.awaiting_bowler && editBowler
      ? memberFor(currentInnings.bowling_team, Number(editBowler))
      : undefined
    runAction(() => scoreBall(match.id, {
      event: 'w',
      out_batsman_id: dismissedMember?.id,
      out_batsman: dismissedMember?.user_name,
      ...(selectedNextBowler ? {
        bowler_id: selectedNextBowler.id,
        bowler: selectedNextBowler.user_name,
      } : {}),
      wicket_type: wicketType || undefined,
      new_batsman_id: incomingMember?.id,
      new_batsman: incomingMember?.user_name,
    }), 'Wicket!').then(ok => {
      if (ok) {
        setAwaitingNextBatsman(false)
        setNextBatsman('')
        setWicketType('')
      }
    })
  }

  // Ball History → [Edit] on a specific ball.
  const openEditBall = (index: number, ball: BallHistoryEntry) => {
    const historical = stateBeforeHistoryIndex(index)
    setEditTarget({ index, ball })
    setEditOutBatsman(ball.out_batsman_id ?? historical.strikerId ?? '')
    setEditWicketType(ball.wicket_type || '')
    setEditNewBatsman(ball.new_batsman_id ?? '')
  }

  const saveEditedBall = (event: BallEvent) => {
    if (!editTarget) return
    const editedOutMember = event === 'w' && editOutBatsman !== ''
      ? memberFor(currentInnings?.batting_team, Number(editOutBatsman))
      : undefined
    const editedIncomingMember = event === 'w' && editNewBatsman !== ''
      ? memberFor(currentInnings?.batting_team, Number(editNewBatsman))
      : undefined
    runAction(() => editBall(match.id, {
      index: editTarget.index,
      event,
      out_batsman_id: editedOutMember?.id,
      out_batsman: editedOutMember?.user_name,
      wicket_type: event === 'w' ? (editWicketType || undefined) : undefined,
      new_batsman_id: editedIncomingMember?.id,
      new_batsman: editedIncomingMember?.user_name,
    }), 'Ball updated.').then(ok => { if (ok) setEditTarget(null) })
  }

  const finishInnings = () => {
    runAction(() => endInnings(match.id), currentKey === '1' ? '1st innings ended.' : 'Innings ended.')
      .then(ok => { if (ok) setConfirmEndInnings(false) })
  }

  const beginNextInnings = () => {
    if (striker === '' || nonStriker === '' || bowler === '') {
      toast.error('Select the new striker, non-striker, and bowler.')
      return
    }
    const nextStrikerMember = memberFor(firstInnings?.bowling_team, Number(striker))
    const nextNonStrikerMember = memberFor(firstInnings?.bowling_team, Number(nonStriker))
    const nextBowlerMember = memberFor(firstInnings?.batting_team, Number(bowler))
    runAction(() => startNextInnings(match.id, {
      striker_id: Number(striker), striker: nextStrikerMember?.user_name,
      non_striker_id: Number(nonStriker), non_striker: nextNonStrikerMember?.user_name,
      bowler_id: Number(bowler), bowler: nextBowlerMember?.user_name,
    }), 'Second innings started.')
      .then(ok => { if (ok) { setStriker(''); setNonStriker(''); setBowler('') } })
  }

  const saveManualScore = async () => {
    setBusy(true)
    try {
      const updated = await updateMatchScore(match.id, {
        team_a_score: scoreA === '' ? null : Number(scoreA),
        team_b_score: scoreB === '' ? null : Number(scoreB),
      })
      refresh(updated)
      toast.success('Score updated.')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not update the score.')
    } finally {
      setBusy(false)
    }
  }

  const finishMatch = async () => {
    setBusy(true)
    try {
      const updated = await completeMatch(match.id, {
        team_a_score: scoreA === '' ? null : Number(scoreA),
        team_b_score: scoreB === '' ? null : Number(scoreB),
      })
      refresh(updated)
      toast.success('Match completed — moved to Past Rankings.')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not complete the match.')
    } finally {
      setBusy(false)
    }
  }

  const battersOfCurrentInnings = currentInnings
    ? (currentInnings.batter_stats ?? Object.entries(currentInnings.batsmen).map(([name, stat]) => ({ ...stat, name })))
    : []
  const bowlersOfCurrentInnings = currentInnings
    ? (currentInnings.bowler_stats ?? Object.entries(currentInnings.bowlers).map(([name, stat]) => ({ ...stat, name })))
    : []

  return (
    <Box className="v2l-cricket-page" sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="xl">
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2, color: '#475569' }}>Back</Button>

        {/* Scoreboard: teams, score, overs, wickets, target and progress in plain words */}
        <Scoreboard
          isLive={match.status === 'live'}
          statusLabel={match.status === 'live' ? 'LIVE' : match.status.toUpperCase()}
          inningsKey={cricketActive ? currentKey : undefined}
          fixture={`${match.date} · ${String(match.time ?? '').slice(0, 5)} · ${match.venue || 'Venue TBD'}`}
          tournament={tournamentName}
          teamAName={match.team_a_name}
          teamBName={match.team_b_name}
          levelText={match.cricket?.tournament_level || match.config_level || 'Not configured'}
          formatText={match.cricket?.max_overs || match.config_overs ? `${match.cricket?.max_overs ?? match.config_overs} Overs` : 'Not configured'}
          innings={cricketActive ? currentInnings : undefined}
          firstInnings={firstInnings}
          target={match.cricket?.target ?? null}
          maxOvers={match.cricket?.max_overs ?? match.config_overs ?? null}
          battingName={teamName(currentInnings?.batting_team)}
          bowlingName={teamName(currentInnings?.bowling_team)}
          situationOverride={isDone && match.cricket?.result_text
            ? (match.cricket.winner_team ? `${teamName(match.cricket.winner_team)} ${match.cricket.result_text}` : match.cricket.result_text)
            : undefined}
        />

        {cricketActive && match.cricket?.toss_text && (
          <Typography variant="body2" sx={{ textAlign: 'center', fontWeight: 700, color: '#92400e', mb: 2 }}>
            🪙 {match.cricket.toss_text}
          </Typography>
        )}

        {/* MATCH COMPLETED — both final scores, winner, result. */}
        {match.cricket?.result_text && (
          <Card sx={{ borderRadius: 3, border: '1px solid #bbf7d0', bgcolor: '#f0fdf4', mb: 3 }}>
            <CardContent sx={{ textAlign: 'center', py: 3 }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', alignItems: 'center', mb: 1.5 }}>
                <EmojiEventsIcon sx={{ color: '#16a34a' }} />
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#166534', letterSpacing: 0.5 }}>MATCH COMPLETED</Typography>
              </Stack>
              <Stack spacing={0.5} sx={{ mb: 1.5 }}>
                {['1', '2'].map(k => match.cricket?.innings?.[k] && (
                  <Typography key={k} sx={{ fontWeight: 700 }}>
                    {teamName(match.cricket.innings[k].batting_team)} {match.cricket.innings[k].score_string}
                  </Typography>
                ))}
              </Stack>
              {match.cricket.winner_team && (
                <Typography sx={{ fontWeight: 800, color: '#166534', mb: 0.5 }}>
                  Winner: {teamName(match.cricket.winner_team)}
                </Typography>
              )}
              <Typography sx={{ color: '#166534' }}>
                {match.cricket.winner_team ? `${teamName(match.cricket.winner_team)} ${match.cricket.result_text}` : match.cricket.result_text}
              </Typography>
            </CardContent>
          </Card>
        )}

        {!canManage && !isDone && (
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
            <CardContent>
              <Typography color="text.secondary" sx={{ textAlign: 'center' }}>
                Only the event admin, umpire, or score card mentor can score this match. You're viewing it live.
              </Typography>
            </CardContent>
          </Card>
        )}

        {/* Scheduled → Start Match (must happen before scoring can begin) */}
        {canManage && !isDone && !cricketActive && match.status === 'scheduled' && (
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                {match.team_a_name} vs {match.team_b_name}
              </Typography>
              <Button variant="contained" color="error" size="large" startIcon={<PlayArrowIcon />} disabled={busy} onClick={startMatch}>
                Start Match
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Start 1st innings — batting team + opening lineup */}
        {canManage && !isDone && !cricketActive && match.status !== 'scheduled' && (
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
            <CardContent>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
                <SportsCricketIcon sx={{ color: meta.color }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Match Setup</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2, mt: -1 }}>
                Record the toss first (who won it and whether they chose to bat or bowl), then the two opening batters and the first bowler. Press Start 1st Innings when ready.
              </Typography>
              <Stack spacing={2}>
                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Typography variant="body2" color="text.secondary">Tournament</Typography>
                  <Typography sx={{ fontWeight: 800 }}>{tournamentName}</Typography>
                </Box>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      select fullWidth label="Tournament Level" value={tournamentLevel} disabled={!!match.config_level}
                      onChange={e => setTournamentLevel(e.target.value as TournamentLevel)}
                    >
                      {levelOptions.map(level => <MenuItem key={level} value={level}>{level}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth type="number" label="Overs per Innings" value={maxOvers}
                      onChange={e => setMaxOvers(e.target.value === '' ? '' : Number(e.target.value))}
                      disabled={!!match.config_overs}
                      helperText={match.config_overs ? 'Set by the Admin for this tournament' : 'Examples: 5, 10, 20 — custom formats are supported'}
                      slotProps={{ htmlInput: { min: 1, max: 100 } }}
                    />
                  </Grid>
                </Grid>
                {/* Step 1 — the toss. Decides who bats first. */}
                <Box sx={{ p: 2, borderRadius: 2, border: '1px solid #e2e8f0', bgcolor: '#fffbeb' }}>
                  <Typography sx={{ fontWeight: 800, mb: 1.5 }}>🪙 Toss</Typography>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        select fullWidth label="Toss won by" value={tossWinner}
                        onChange={e => changeToss(Number(e.target.value), tossDecision)}
                      >
                        <MenuItem value={match.team_a}>{match.team_a_name}</MenuItem>
                        <MenuItem value={match.team_b}>{match.team_b_name}</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        select fullWidth label="Elected to" value={tossDecision} disabled={tossWinner === ''}
                        onChange={e => changeToss(tossWinner, e.target.value as 'bat' | 'bowl')}
                      >
                        <MenuItem value="bat">Bat first</MenuItem>
                        <MenuItem value="bowl">Bowl first</MenuItem>
                      </TextField>
                    </Grid>
                  </Grid>
                  {battingTeam !== '' && tossWinner !== '' && (
                    <Typography variant="body2" sx={{ mt: 1.5, fontWeight: 700, color: '#92400e' }}>
                      {teamName(Number(tossWinner))} won the toss and elected to {tossDecision}. {teamName(Number(battingTeam))} bat first.
                    </Typography>
                  )}
                </Box>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField select fullWidth label="Striker" value={striker} onChange={e => setStriker(Number(e.target.value))} disabled={!battingTeam}>
                      {playingPlayers(battingTeam || undefined).filter(p => p.id !== nonStriker).map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField select fullWidth label="Non-Striker" value={nonStriker} onChange={e => setNonStriker(Number(e.target.value))} disabled={!battingTeam}>
                      {playingPlayers(battingTeam || undefined).filter(p => p.id !== striker).map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField select fullWidth label="Bowler" value={bowler} onChange={e => setBowler(Number(e.target.value))} disabled={!battingTeam}>
                      {eligibleBowlersFor(battingTeam ? (battingTeam === match.team_a ? match.team_b : match.team_a) : undefined).map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
                    </TextField>
                  </Grid>
                </Grid>
                {(selectedStrikerMember || selectedNonStrikerMember || selectedBowlerMember) && (
                  <Grid container spacing={1.5}>
                    {[
                      ['STRIKER', selectedStrikerMember],
                      ['NON-STRIKER', selectedNonStrikerMember],
                      ['BOWLER', selectedBowlerMember],
                    ].map(([label, member]) => member ? (
                      <Grid size={{ xs: 12, sm: 4 }} key={String(label)}>
                        <Box sx={{ p: 1.5, borderRadius: 2.5, border: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
                          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                            <Avatar src={livePlayerPhoto(member as TeamMemberItem)} sx={{ width: 48, height: 48, bgcolor: '#e2e8f0', color: '#475569', fontWeight: 800 }}>
                              {(member as TeamMemberItem).user_name?.charAt(0)?.toUpperCase()}
                            </Avatar>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748b' }}>{label as string}</Typography>
                              <Typography sx={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(member as TeamMemberItem).user_name}</Typography>
                              <Typography variant="caption" color="text.secondary">{(member as TeamMemberItem).position || 'Player'}</Typography>
                            </Box>
                          </Stack>
                        </Box>
                      </Grid>
                    ) : null)}
                  </Grid>
                )}
                <Button variant="contained" color="error" size="large" disabled={busy} onClick={startScoring}>Start 1st Innings</Button>
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* Innings completed, ready for the 2nd — End 1st Innings never
            starts the 2nd automatically; this is a separate, explicit step. */}
        {canManage && !isDone && cricketActive && currentInnings?.completed && currentKey === '1' && (
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>1st Innings Over</Typography>
              <Typography sx={{ fontWeight: 700, mb: 0.5 }}>
                {teamName(firstInnings?.batting_team)} {firstInnings?.score_string}
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Target for {teamName(firstInnings?.bowling_team)}: <b>{match.cricket?.target ?? (firstInnings?.runs ?? 0) + 1}</b>
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>Start 2nd Innings</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>The teams swap roles: pick the two opening batters from the team that bowled first, and the first bowler from the team that batted first.</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}><TextField select fullWidth label="Striker" value={striker} onChange={e => setStriker(Number(e.target.value))}>{playingPlayers(firstInnings?.bowling_team).filter(p => p.id !== nonStriker).map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}</TextField></Grid>
                <Grid size={{ xs: 12, sm: 4 }}><TextField select fullWidth label="Non-Striker" value={nonStriker} onChange={e => setNonStriker(Number(e.target.value))}>{playingPlayers(firstInnings?.bowling_team).filter(p => p.id !== striker).map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}</TextField></Grid>
                <Grid size={{ xs: 12, sm: 4 }}><TextField select fullWidth label="Bowler" value={bowler} onChange={e => setBowler(Number(e.target.value))}>{eligibleBowlersFor(firstInnings?.batting_team).map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}</TextField></Grid>
              </Grid>
              <Button variant="contained" color="error" disabled={busy} onClick={beginNextInnings} sx={{ mt: 2 }}>
                Start 2nd Innings
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Innings 2 is over but the match has not been saved yet. */}
        {canManage && !isDone && cricketActive && currentInnings?.completed && currentKey === '2' && (
          <div className="ls2-finish">
            <div>
              <strong>The 2nd innings is finished.</strong>
              <p>Press "End match" to save the final result and winner.</p>
            </div>
            <Button variant="contained" color="success" disabled={busy} startIcon={<CheckCircleOutlineIcon />} onClick={finishMatch}>End match</Button>
          </div>
        )}

        {/* Live board — phone: this over, scoring buttons, players. Desktop: scoring buttons left, over + players right. */}
        {liveBoardVisible && currentInnings && (
          <div className={`ls2-grid ${canManage ? 'has-scorer' : ''}`}>
            <div className="ls2-area-over">
              <OverTracker balls={currentOverBalls} overNumber={latestOverNumber} maxOvers={match.cricket?.max_overs ?? null} />
            </div>

            {canManage && (
              <div className="ls2-area-scorer">
                <ScorerPad
                  strikerName={currentInnings.striker}
                  bowlerName={displayedBowlerName}
                  locked={padLocked}
                  busy={busy}
                  lockReason={padLockReason}
                  inningsKey={currentKey}
                  lastBallText={lastBall ? `${lastBall.over_ball} · ${ballOutcomeText(lastBall)}` : undefined}
                  canUndo={!!currentInnings.history.length}
                  onHit={hitBall}
                  onUndo={() => runAction(() => undoBall(match.id), 'Last ball undone.')}
                  onEndInnings={() => setConfirmEndInnings(true)}
                  onEndMatch={finishMatch}
                >
                  {currentInnings.awaiting_bowler && (
                    <div className="ls2-nextbowler">
                      <div>
                        <b>Over {Math.floor(currentInnings.legal_balls / 6)} complete</b>
                        <p>{currentOverBalls.reduce((sum, ball) => sum + ball.runs, 0)} runs and {currentOverBalls.filter(ball => ball.wicket).length} wicket(s) in that over. A different bowler must bowl the next over.</p>
                      </div>
                      <TextField
                        select size="small" label="Who bowls the next over?"
                        value={editBowler === currentInnings.bowler_id ? '' : editBowler}
                        onChange={e => setEditBowler(Number(e.target.value))}
                        fullWidth
                      >
                        {bowlingPlayers
                          .filter(p => p.id !== currentInnings.bowler_id && p.id !== currentInnings.previous_bowler_id)
                          .map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
                      </TextField>
                    </div>
                  )}
                </ScorerPad>
              </div>
            )}

            <div className="ls2-area-crease">
              <CreaseCards
                striker={{ name: currentInnings.striker, member: strikerMember, stat: strikerStat }}
                nonStriker={{ name: currentInnings.non_striker, member: nonStrikerMember, stat: nonStrikerStat }}
                bowler={{ name: displayedBowlerName, member: bowlerMember, stat: currentBowlerStat }}
                innings={currentInnings}
              />
            </div>
          </div>
        )}

        {/* Ball-by-ball — grouped by over. Every stored delivery remains visible
            and keeps its Edit action while the match is live. */}
        {cricketActive && !isDone && currentInnings && currentInnings.history.length > 0 && (
          <Card className="live-score-panel live-score-history" sx={{ mb: 3 }}>
            <CardContent>
              <Box className="live-score-section-heading">
                <Box>
                  <Typography className="live-score-section-kicker">COMMENTARY</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 900 }}>Ball-by-ball history</Typography>
                  <Typography variant="body2" color="text.secondary">Every recorded delivery, grouped by over.</Typography>
                </Box>
                <Box className="live-score-section-counter">
                  <Typography variant="caption">DELIVERIES</Typography>
                  <Typography>{currentInnings.history.length}</Typography>
                </Box>
              </Box>

              <Box className="live-score-history-scroll">
                {Object.entries(groupedCurrentHistory).map(([over, balls]) => {
                  const overRuns = balls.reduce((sum, ball) => sum + ball.runs, 0)
                  const overWickets = balls.filter(ball => ball.wicket).length
                  return (
                    <Box key={over} className="live-score-over-block">
                      <Box className="live-score-over-block__header">
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Box className="live-score-over-number">{over}</Box>
                          <Box>
                            <Typography className="live-score-over-title">Over {over}</Typography>
                            <Typography variant="caption" color="text.secondary">{balls.length} recorded event{balls.length === 1 ? '' : 's'}</Typography>
                          </Box>
                        </Stack>
                        <Stack direction="row" spacing={0.75}>
                          <Box className="live-score-over-stat"><strong>{overRuns}</strong><span>runs</span></Box>
                          <Box className={`live-score-over-stat ${overWickets ? 'has-wicket' : ''}`}><strong>{overWickets}</strong><span>wkts</span></Box>
                        </Stack>
                      </Box>

                      <Box className="live-score-over-deliveries">
                        {balls.map((b) => {
                          const globalIndex = currentInnings.history.indexOf(b)
                          const batter = memberFor(currentInnings.batting_team, b.batsman_id, b.batsman)
                          const deliveryBowler = memberFor(currentInnings.bowling_team, b.bowler_id, b.bowler)
                          return (
                            <Box
                              key={`${b.over_ball}-${globalIndex}`}
                              className={b.wicket ? 'live-score-history-row is-wicket' : 'live-score-history-row'}
                            >
                              <Box className="live-score-history-ballno">{b.over_ball}</Box>
                              <Avatar src={livePlayerPhoto(batter)} className="live-score-history-avatar">
                                {b.batsman?.charAt(0)?.toUpperCase()}
                              </Avatar>
                              <Box className="live-score-history-copy">
                                <Typography className="live-score-history-batter">{b.batsman}</Typography>
                                <Typography className={b.wicket ? 'live-score-history-outcome is-wicket' : 'live-score-history-outcome'}>{ballOutcomeText(b)}</Typography>
                                <Stack direction="row" spacing={0.65} className="live-score-history-bowler">
                                  <Avatar src={livePlayerPhoto(deliveryBowler)}>{b.bowler?.charAt(0)?.toUpperCase()}</Avatar>
                                  <Typography variant="caption">{b.bowler}</Typography>
                                  {b.wicket_type && <Typography variant="caption" color="error.main">· {b.wicket_type}</Typography>}
                                </Stack>
                              </Box>
                              {canManage && (
                                <Button className="live-score-history-edit" size="small" startIcon={<EditOutlinedIcon fontSize="small" />} onClick={() => openEditBall(globalIndex, b)}>
                                  Edit
                                </Button>
                              )}
                            </Box>
                          )
                        })}
                      </Box>
                    </Box>
                  )
                })}
              </Box>
            </CardContent>
          </Card>
        )}

        {cricketActive && currentInnings?.player_statuses && (
          <Card className="live-score-panel live-score-status" sx={{ mb: 3 }}>
            <CardContent>
              <Box className="live-score-section-heading">
                <Box>
                  <Typography className="live-score-section-kicker">SQUAD STATUS</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 900 }}>Batting availability</Typography>
                  <Typography variant="body2" color="text.secondary">See who is batting, waiting, out, or listed as a substitute.</Typography>
                </Box>
              </Box>
              <Box className="live-score-status-grid">
                {currentInnings.player_statuses.map(p => {
                  const member = memberFor(currentInnings.batting_team, p.player_id, p.name)
                  const statusClass = String(p.status || 'Not Batted').toLowerCase().replace(/\s+/g, '-')
                  return (
                    <Box key={p.player_id ?? p.user} className={`live-score-status-card status-${statusClass}`}>
                      <Avatar src={livePlayerPhoto(member)}>
                        {p.name?.charAt(0)?.toUpperCase()}
                      </Avatar>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography className="live-score-status-name">{p.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{member?.position || 'Player'}</Typography>
                      </Box>
                      <Box className="live-score-status-badge">{p.status}</Box>
                    </Box>
                  )
                })}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Batting / bowling figures for the current (still in-progress)
            innings — once the match is Completed, the full scorecard
            below covers both innings instead, so this is hidden then. */}
        {!isDone && cricketActive && currentInnings && (battersOfCurrentInnings.length > 0 || bowlersOfCurrentInnings.length > 0) && (
          <Card className="live-score-panel live-score-scorecard" sx={{ mb: 3 }}>
            <CardContent>
              <Box className="live-score-section-heading">
                <Box>
                  <Typography className="live-score-section-kicker">SCORECARD</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 900 }}>Innings statistics</Typography>
                  <Typography variant="body2" color="text.secondary">Batting and bowling figures for the current innings.</Typography>
                </Box>
                <Chip size="small" label={`${currentInnings.runs}/${currentInnings.wickets} · ${currentInnings.overs_display} ov`} className="live-score-context-chip" />
              </Box>
              <Box className="live-score-scorecard-grid">
              {battersOfCurrentInnings.length > 0 && (
                <Box className="live-score-scorecard-section">
                  <Typography variant="subtitle2" className="live-score-scorecard-title">BATTERS</Typography>
                  <Box sx={{ overflowX: 'auto' }}>
                  <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                    <Box component="thead">
                      <Box component="tr" sx={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>
                        <Box component="th" sx={{ py: 0.75, px: 1, fontWeight: 600 }}>Batter</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Runs</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Balls</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Fours</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Sixes</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>S/R</Box>
                      </Box>
                    </Box>
                    <Box component="tbody">
                      {battersOfCurrentInnings.map((s) => {
                        const name = s.name || 'Unknown'
                        const member = memberFor(currentInnings.batting_team, s.player_id, name)
                        const isStriker = s.player_id != null
                          ? s.player_id === currentInnings.striker_id
                          : name === currentInnings.striker
                        return (
                          <Box component="tr" key={s.player_id ?? name} sx={{ borderBottom: '1px solid #f1f5f9' }}>
                            <Box component="td" sx={{ py: 0.75, px: 1, fontWeight: isStriker ? 700 : 400 }}>
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 180 }}>
                                <Avatar src={livePlayerPhoto(member)} sx={{ width: 32, height: 32 }}>
                                  {name.charAt(0).toUpperCase()}
                                </Avatar>
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: isStriker ? 800 : 600 }}>
                                    {name}{s.out ? ' (out)' : isStriker ? ' *' : ''}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">{member?.position || 'Player'}</Typography>
                                </Box>
                              </Stack>
                            </Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 700 }}>{s.runs}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.balls}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.fours}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.sixes}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.sr.toFixed(2)}</Box>
                          </Box>
                        )
                      })}
                    </Box>
                  </Box>
                </Box>
                </Box>
              )}

              {bowlersOfCurrentInnings.length > 0 && (
                <Box className="live-score-scorecard-section">
                  <Typography variant="subtitle2" className="live-score-scorecard-title">BOWLERS</Typography>
                  <Box sx={{ overflowX: 'auto' }}>
                  <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                    <Box component="thead">
                      <Box component="tr" sx={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>
                        <Box component="th" sx={{ py: 0.75, px: 1, fontWeight: 600 }}>Bowler</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Overs</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }} title="Overs in which the bowler gave no runs">Maidens</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Runs</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Wkts</Box>
                        <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>Econ</Box>
                      </Box>
                    </Box>
                    <Box component="tbody">
                      {bowlersOfCurrentInnings.map((s) => {
                        const name = s.name || 'Unknown'
                        const member = memberFor(currentInnings.bowling_team, s.player_id, name)
                        const isCurrent = s.player_id != null
                          ? s.player_id === currentInnings.bowler_id
                          : name === currentInnings.bowler
                        return (
                          <Box component="tr" key={s.player_id ?? name} sx={{ borderBottom: '1px solid #f1f5f9' }}>
                            <Box component="td" sx={{ py: 0.75, px: 1, fontWeight: isCurrent ? 700 : 400 }}>
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 180 }}>
                                <Avatar src={livePlayerPhoto(member)} sx={{ width: 32, height: 32 }}>
                                  {name.charAt(0).toUpperCase()}
                                </Avatar>
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: isCurrent ? 800 : 600 }}>{name}</Typography>
                                  <Typography variant="caption" color="text.secondary">{member?.position || 'Player'}</Typography>
                                </Box>
                              </Stack>
                            </Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{Math.floor(s.balls / 6)}.{s.balls % 6}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.maidens}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.runs}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 700 }}>{s.wickets}</Box>
                            <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.economy.toFixed(2)}</Box>
                          </Box>
                        )
                      })}
                    </Box>
                  </Box>
                </Box>
                </Box>
              )}
              </Box>

              <ExtrasBreakdown innings={currentInnings} />
              <p className="ls2-tablegend">
                <b>Balls</b> = balls faced · <b>Fours / Sixes</b> = boundaries hit · <b>S/R</b> (strike rate) = runs per 100 balls ·
                <b> Maidens</b> = overs with no runs given · <b>Wkts</b> = wickets taken · <b>Econ</b> (economy) = runs given per over.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Full scorecard — final score, overs, winner (above), batting +
            bowling figures, extras, and ball-by-ball history for BOTH
            innings. Nothing here is ever deleted; it's exactly what's
            left in the (immutable, since the match is Completed) scorecard. */}
        {isDone && cricketActive && (
          <Stack spacing={2} sx={{ mb: 2 }}>
            {['1', '2'].map(k => {
              const inn = match.cricket?.innings?.[k]
              if (!inn) return null
              // Prefer the API's row lists (they carry player_id/name); fall back to the name->stat maps.
              const batters = inn.batter_stats ?? Object.entries(inn.batsmen).map(([name, stat]) => ({ ...stat, name }))
              const bowlers = inn.bowler_stats ?? Object.entries(inn.bowlers).map(([name, stat]) => ({ ...stat, name }))
              return (
                <Card key={k} sx={{ borderRadius: 3, border: '1px solid #e2e8f0' }}>
                  <CardContent>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 700 }}>Innings {k}</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                      {teamName(inn.batting_team)} {inn.score_string}
                    </Typography>

                    {batters.length > 0 && (
                      <Box sx={{ mb: 2, overflowX: 'auto' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1 }}>BATTERS</Typography>
                        <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                          <Box component="thead">
                            <Box component="tr" sx={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>
                              <Box component="th" sx={{ py: 0.75, px: 1, fontWeight: 600 }}>Batter</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>R</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>B</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>4s</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>6s</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>SR</Box>
                            </Box>
                          </Box>
                          <Box component="tbody">
                            {batters.map((s) => {
                              const name = s.name || 'Unknown'
                              const member = memberFor(inn.batting_team, s.player_id, name)
                              return (
                                <Box component="tr" key={s.player_id ?? name} sx={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <Box component="td" sx={{ py: 0.75, px: 1 }}>
                                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 180 }}>
                                      <Avatar src={livePlayerPhoto(member)} sx={{ width: 32, height: 32 }}>
                                        {name.charAt(0).toUpperCase()}
                                      </Avatar>
                                      <Box>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{name}{s.out ? ' (out)' : ' (not out)'}</Typography>
                                        <Typography variant="caption" color="text.secondary">{member?.position || 'Player'}</Typography>
                                      </Box>
                                    </Stack>
                                  </Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 700 }}>{s.runs}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.balls}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.fours}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.sixes}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.sr.toFixed(2)}</Box>
                                </Box>
                              )
                            })}
                          </Box>
                        </Box>
                      </Box>
                    )}

                    {bowlers.length > 0 && (
                      <Box sx={{ mb: 2, overflowX: 'auto' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1 }}>BOWLERS</Typography>
                        <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                          <Box component="thead">
                            <Box component="tr" sx={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>
                              <Box component="th" sx={{ py: 0.75, px: 1, fontWeight: 600 }}>Bowler</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>O</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>M</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>R</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>W</Box>
                              <Box component="th" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 600 }}>ECO</Box>
                            </Box>
                          </Box>
                          <Box component="tbody">
                            {bowlers.map((s) => {
                              const name = s.name || 'Unknown'
                              const member = memberFor(inn.bowling_team, s.player_id, name)
                              return (
                                <Box component="tr" key={s.player_id ?? name} sx={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <Box component="td" sx={{ py: 0.75, px: 1 }}>
                                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 180 }}>
                                      <Avatar src={livePlayerPhoto(member)} sx={{ width: 32, height: 32 }}>
                                        {name.charAt(0).toUpperCase()}
                                      </Avatar>
                                      <Box>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{name}</Typography>
                                        <Typography variant="caption" color="text.secondary">{member?.position || 'Player'}</Typography>
                                      </Box>
                                    </Stack>
                                  </Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{Math.floor(s.balls / 6)}.{s.balls % 6}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.maidens}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.runs}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center', fontWeight: 700 }}>{s.wickets}</Box>
                                  <Box component="td" sx={{ py: 0.75, px: 1, textAlign: 'center' }}>{s.economy.toFixed(2)}</Box>
                                </Box>
                              )
                            })}
                          </Box>
                        </Box>
                      </Box>
                    )}

                    <ExtrasBreakdown innings={inn} />

                    {inn.history.length > 0 && (
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#64748b', mb: 1 }}>Ball-by-Ball</Typography>
                        <Stack spacing={1.5}>
                          {Object.entries(groupBallsByOver(inn.history)).map(([over, balls]) => (
                            <Box key={over}>
                              <Typography variant="caption" sx={{ fontWeight: 900, color: '#334155' }}>OVER {over}</Typography>
                              <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                                {balls.map((b, i) => {
                                  const batter = memberFor(inn.batting_team, b.batsman_id, b.batsman)
                                  const deliveryBowler = memberFor(inn.bowling_team, b.bowler_id, b.bowler)
                                  return (
                                    <Stack key={`${b.over_ball}-${i}`} direction="row" spacing={1} sx={{ alignItems: 'center', p: 0.75, borderRadius: 1.5, bgcolor: b.wicket ? '#fff7f7' : '#f8fafc' }}>
                                      <Typography variant="body2" sx={{ minWidth: 38, fontWeight: 800 }}>{b.over_ball}</Typography>
                                      <Avatar src={livePlayerPhoto(batter)} sx={{ width: 28, height: 28, fontSize: 12, bgcolor: '#e2e8f0' }}>{b.batsman?.charAt(0)?.toUpperCase()}</Avatar>
                                      <Typography variant="body2" sx={{ flex: 1, fontWeight: 600 }}>{b.batsman} → {ballOutcomeText(b)}</Typography>
                                      <Avatar src={livePlayerPhoto(deliveryBowler)} sx={{ width: 22, height: 22, fontSize: 10, bgcolor: '#dbeafe' }}>{b.bowler?.charAt(0)?.toUpperCase()}</Avatar>
                                      <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>{b.bowler}</Typography>
                                    </Stack>
                                  )
                                })}
                              </Stack>
                            </Box>
                          ))}
                        </Stack>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </Stack>
        )}

        {/* Manual override + complete — intentionally secondary to the normal cricket scoring flow. */}
        {canManage && !isDone && (
          <Box component="details" className="live-score-admin-tools">
            <Box component="summary">
              <Box>
                <Typography sx={{ fontWeight: 900 }}>Match administration</Typography>
                <Typography variant="caption" color="text.secondary">Manual score correction and match completion tools</Typography>
              </Box>
              <Typography className="live-score-admin-tools__hint">Open tools</Typography>
            </Box>
          <Card className="live-score-admin-card">
            <CardContent>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1.5 }}>
                Manual Score Override
              </Typography>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
                <TextField
                  type="number" size="small" label={match.team_a_name} value={scoreA} onChange={e => setScoreA(e.target.value)}
                  slotProps={{ htmlInput: { min: 0 } }} sx={{ flex: 1 }}
                />
                <TextField
                  type="number" size="small" label={match.team_b_name} value={scoreB} onChange={e => setScoreB(e.target.value)}
                  slotProps={{ htmlInput: { min: 0 } }} sx={{ flex: 1 }}
                />
              </Stack>
              <Divider sx={{ mb: 2 }} />
              <Stack direction="row" spacing={1.5}>
                <Button fullWidth variant="outlined" disabled={busy} onClick={saveManualScore}>
                  Update Score
                </Button>
                <Button
                  fullWidth variant="contained" color="success" disabled={busy}
                  startIcon={<CheckCircleOutlineIcon />} onClick={finishMatch}
                >
                  Mark Completed
                </Button>
              </Stack>
            </CardContent>
          </Card>
          </Box>
        )}
      </Container>

      {/* Edit a specific past ball (Ball History → [Edit]). Pick the
          corrected outcome; for a Wicket, out-player + wicket type first. */}
      <Dialog className="v2l-cricket-dialog" open={!!editTarget} onClose={() => setEditTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700 }}>
          Edit Ball {editTarget ? `(${editTarget.ball.over_ball})` : ''}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose the corrected outcome for this ball. The score, overs, and figures are recalculated automatically.
          </Typography>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1 }}>Runs</Typography>
          <Grid container spacing={1} sx={{ mb: 2 }}>
            {RUN_BUTTONS.map(b => (
              <Grid size={{ xs: 4, sm: 2 }} key={b.event}>
                <Button
                  fullWidth disabled={busy} onClick={() => saveEditedBall(b.event)}
                  sx={{ bgcolor: b.color, color: 'white', fontWeight: 800, py: 1, borderRadius: 2, '&:hover': { bgcolor: b.color, filter: 'brightness(0.9)' } }}
                >
                  {b.label}
                </Button>
              </Grid>
            ))}
          </Grid>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1 }}>Extras</Typography>
          <Grid container spacing={1} sx={{ mb: 2 }}>
            {EXTRA_BUTTONS.map(b => (
              <Grid size={{ xs: 6, sm: 3 }} key={b.event}>
                <Button fullWidth variant="outlined" disabled={busy} onClick={() => saveEditedBall(b.event)} sx={{ py: 1, fontWeight: 700 }}>
                  {b.label}
                </Button>
              </Grid>
            ))}
          </Grid>

          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#64748b', mb: 1 }}>Wicket</Typography>
          <Grid container spacing={2} sx={{ mb: 1.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField select fullWidth size="small" label="Out Player" value={editOutBatsman} onChange={e => setEditOutBatsman(Number(e.target.value))}>
                {editOutCandidates.map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select fullWidth size="small" label="Wicket Type" value={editWicketType}
                onChange={e => {
                  const type = e.target.value
                  setEditWicketType(type)
                  if (type !== 'Run Out' && type !== 'Other' && editHistoricalState?.strikerId != null) {
                    setEditOutBatsman(editHistoricalState.strikerId)
                  }
                }}
              >
                {WICKET_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
          </Grid>
          {(editHistoricalState?.wickets ?? 0) < 9 && (
            <TextField select fullWidth size="small" label="New Batsman" value={editNewBatsman} onChange={e => setEditNewBatsman(Number(e.target.value))} sx={{ mb: 1.5 }}>
              {editEligibleNewBatsmen.map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
            </TextField>
          )}
          <Button
            fullWidth variant="contained" color="error"
            disabled={busy || !editWicketType || !editOutBatsman || ((editHistoricalState?.wickets ?? 0) < 9 && !editNewBatsman)}
            onClick={() => saveEditedBall('w')}
          >
            Save as Wicket
          </Button>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setEditTarget(null)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      {/* Wicket popup — dismissed registered player + eligible replacement. */}
      <Dialog className="v2l-cricket-dialog" open={awaitingNextBatsman} onClose={() => {}} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Wicket!</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Three quick steps: who is out, how they were out, and who comes in next. Nothing is saved until you press Confirm Wicket.
          </Typography>
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <TextField select fullWidth label="1. Who is out?" value={outBatsman} onChange={e => setOutBatsman(Number(e.target.value))}>
              {(wicketType && wicketType !== 'Run Out' && wicketType !== 'Other'
                ? [{ id: currentInnings?.striker_id, name: currentInnings?.striker }]
                : [
                    { id: currentInnings?.striker_id, name: currentInnings?.striker },
                    { id: currentInnings?.non_striker_id, name: currentInnings?.non_striker },
                  ]
              ).filter(ref => ref.id != null).map(ref => {
                const member = memberFor(currentInnings?.batting_team, ref.id, ref.name)
                return member ? <MenuItem key={member.id} value={member.id}>{playerOption(member)}</MenuItem> : null
              })}
            </TextField>

            {outBatsman && (() => {
              const dismissed = memberFor(currentInnings?.batting_team, Number(outBatsman))
              return dismissed ? (
                <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: '#fff1f2', border: '1px solid #fecdd3' }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Avatar src={livePlayerPhoto(dismissed)} sx={{ width: 56, height: 56 }}>
                      {dismissed.user_name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                      <Typography sx={{ fontWeight: 800 }}>{dismissed.user_name}</Typography>
                      <Typography variant="body2" color="text.secondary">{dismissed.position || 'Player'}</Typography>
                      <Chip label="OUT" color="error" size="small" sx={{ mt: 0.5, fontWeight: 900 }} />
                    </Box>
                  </Stack>
                </Box>
              ) : null
            })()}

            <TextField
              select fullWidth label="2. How were they out?" value={wicketType}
              slotProps={{ select: { renderValue: (v: unknown) => String(v) } }}
              onChange={e => {
                const type = e.target.value
                setWicketType(type)
                if (type !== 'Run Out' && type !== 'Other') setOutBatsman(currentInnings?.striker_id ?? '')
              }}
            >
              {WICKET_TYPES.map(t => (
                <MenuItem key={t} value={t}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{t}</Typography>
                    <Typography variant="caption" color="text.secondary">{WICKET_HELP[t] ?? ''}</Typography>
                  </Box>
                </MenuItem>
              ))}
            </TextField>
            {(currentInnings?.wickets ?? 0) < 9 && (
              <>
                <TextField select fullWidth label="3. Who bats next?" value={nextBatsman} onChange={e => setNextBatsman(Number(e.target.value))}>
                  {eligibleNewBatsmen.map(p => <MenuItem key={p.id} value={p.id}>{playerOption(p)}</MenuItem>)}
                </TextField>
                {nextBatsman && (() => {
                  const incoming = memberFor(currentInnings?.batting_team, Number(nextBatsman))
                  return incoming ? (
                    <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Avatar src={livePlayerPhoto(incoming)} sx={{ width: 54, height: 54, bgcolor: '#dcfce7', color: '#166534', fontWeight: 800 }}>
                          {incoming.user_name?.charAt(0)?.toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography variant="caption" sx={{ color: '#166534', fontWeight: 900 }}>NEW BATSMAN</Typography>
                          <Typography sx={{ fontWeight: 800 }}>{incoming.user_name}</Typography>
                          <Typography variant="body2" color="text.secondary">{incoming.position || 'Player'}</Typography>
                        </Box>
                      </Stack>
                    </Box>
                  ) : null
                })()}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => { setAwaitingNextBatsman(false); setWicketType('') }}>Cancel</Button>
          <Button variant="contained" color="error" disabled={busy || !wicketType || ((currentInnings?.wickets ?? 0) < 9 && !nextBatsman)} onClick={confirmWicket}>Confirm Wicket</Button>
        </DialogActions>
      </Dialog>

      {/* End 1st Innings / End Innings confirmation. */}
      <Dialog className="v2l-cricket-dialog" open={confirmEndInnings} onClose={() => setConfirmEndInnings(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700 }}>
          {currentKey === '1' ? 'End 1st Innings?' : 'End this innings?'}
        </DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {currentKey === '1'
              ? `This locks in ${teamName(currentInnings?.batting_team)}'s score of ${currentInnings?.score_string} and sets the target. The 2nd innings will NOT start automatically — you'll choose the new lineup next.`
              : 'This ends the innings without recording the match result. Use "End Match" instead once the chase is decided.'}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setConfirmEndInnings(false)}>Cancel</Button>
          <Button variant="contained" color="error" disabled={busy} onClick={finishInnings}>Confirm</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
