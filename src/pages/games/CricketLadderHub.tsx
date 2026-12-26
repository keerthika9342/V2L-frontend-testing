import { isIncomplete } from './RegistrationBanner'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  LinearProgress, Stack, Tab, Tabs, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import SportsCricketIcon from '@mui/icons-material/SportsCricket'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined'
import LiveTvOutlinedIcon from '@mui/icons-material/LiveTvOutlined'
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined'
import toast from 'react-hot-toast'
import { getMatches } from '../../api/games'
import type { EventItem, MatchItem, TeamItem } from '../../api/games'
import {
  LADDER_LEVELS, answerLadderChallenge, apiErrorText, getLadderChallenges, getLadderEntry, getLadderOverview,
  getLadderSeries, getLadderStandings, getLadderTopFour, getMyRegistrations, joinLadder, sendLadderChallenge, withdrawLadderChallenge,
  type LadderChallenge, type LadderEntryResponse, type LadderLevel, type LadderOverview, type LadderRow,
  type LadderSeries, type LadderStandings, type TeamLocation, type LadderTopFour, type OpponentOption,
} from '../../api/cricketLadder'
import { MatchScorecard } from './MatchScorecard'
import { LadderAreaTab } from './LadderAreaTab'
import { TournamentStructureCard } from './TournamentStructureCard'
import './cricketUx.css'
import { PoolBestPlayers } from './PoolBestPlayers'

// ══════════════════════════════════════════════════════════════════════════
// Cricket on the user app: ONE points ladder per game.
//   Village → Taluk → Revenue Division → District → Zone → Tamil Nadu State
// A team plays challenge matches in its pool; points carry over and the team
// moves up when it reaches the level's target.  The State top four win.
// ══════════════════════════════════════════════════════════════════════════

type HubTab = 'play' | 'area' | 'standings' | 'challenges' | 'matches' | 'top4'

type Props = {
  event: EventItem
  myTeam?: TeamItem
  isTeamLeader: boolean
  reload: () => Promise<void> | void
}

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''

const Panel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}><CardContent>{children}</CardContent></Card>
)

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <Box sx={{ py: 5, textAlign: 'center', border: '1px dashed #cbd5e1', borderRadius: 3, bgcolor: '#f8fafc' }}>
    <Typography color="text.secondary">{text}</Typography>
  </Box>
)

const StandingsTable: React.FC<{ rows: LadderRow[]; topN: number; highlightTeam?: number; qualifyLabel?: string; cutoff?: number }> = ({ rows, topN, highlightTeam, qualifyLabel, cutoff }) => {
  const openTeam = useNavigate()
  return (
  <Box className="v2l-ux-table" sx={{ overflowX: 'auto', border: '1px solid #dbe6f3', borderRadius: 3, bgcolor: 'white' }}>
    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
      <Box component="thead" sx={{ bgcolor: '#eff6ff', color: '#1e40af', fontSize: 12 }}>
        <tr>
          {[['#', 'Position'], ['Team', 'Team'], ['Played', 'Matches played'], ['Won', 'Matches won'], ['Lost', 'Matches lost'], ['Run rate', 'Net run rate - used to separate teams on equal points'], ['Points', 'Points earned']].map(([h, tip], i) => (
            <Box component="th" key={h} title={tip} className={h === 'Run rate' ? 'v2l-ux-hide-xs' : undefined}
              sx={{ p: 1, textAlign: i < 2 ? 'left' : 'center', fontWeight: 700 }}>{h}</Box>
          ))}
        </tr>
      </Box>
      <tbody>
        {rows.map((r, idx) => (
          <React.Fragment key={r.entry}>
          {cutoff != null && idx === cutoff && (
            <tr><Box component="td" colSpan={7} className="v2l-ux-cutline">▲ Qualification line — the teams above it move up to the next round</Box></tr>
          )}
          <Box component="tr" className={r.top_four ? 'v2l-ux-qualified' : undefined} sx={{ borderTop: '1px solid #e2e8f0', bgcolor: r.team === highlightTeam ? '#dbeafe' : r.top_four ? '#f0f7ff' : undefined }}>
            <Box component="td" sx={{ p: 1, fontWeight: 700 }}>{r.rank}</Box>
            <Box component="td" sx={{ p: 1 }}>
              <Typography role="link" title="Open team history" onClick={() => openTeam(`/app/games/teams/${r.team}/history`)}
                sx={{ fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'inline-block', '&:hover': { color: 'primary.main', textDecoration: 'underline' } }}>{r.team_name}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{r.village}</Typography>
              {r.top_four && <Chip size="small" color="success" label={qualifyLabel ?? `Top ${topN}`} sx={{ ml: 1, height: 18, fontSize: 11 }} />}
              {r.players && r.players.length > 0 && (
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: '#1d4ed8' }}>
                  🏏 {r.players.filter(p => p.role === 'Player').map(p => p.name + (p.is_leader ? ' (C)' : '')).join(', ')}
                </Typography>
              )}
            </Box>
            <Box component="td" sx={{ p: 1, textAlign: 'center' }}>{r.played}</Box>
            <Box component="td" sx={{ p: 1, textAlign: 'center' }}>{r.won}</Box>
            <Box component="td" sx={{ p: 1, textAlign: 'center' }}>{r.lost}</Box>
            <Box component="td" className="v2l-ux-hide-xs" sx={{ p: 1, textAlign: 'center' }}>{r.nrr.toFixed(2)}</Box>
            <Box component="td" sx={{ p: 1, textAlign: 'center', fontWeight: 800 }}>{r.points}</Box>
          </Box>
          </React.Fragment>
        ))}
      </tbody>
    </Box>
  </Box>
  )
}

const LocationBlock: React.FC<{ loc?: TeamLocation | null; teamName: string }> = ({ loc, teamName }) => !loc ? null : (
  <Box sx={{ mt: 1, p: 1.5, bgcolor: '#f1f5f9', borderRadius: 2, fontSize: 13, lineHeight: 1.7 }}>
    <div><b>Team Name:</b> {teamName}</div>
    {loc.tournament_level && <div><b>Tournament Level:</b> {loc.tournament_level}</div>}
    <div><b>District:</b> {loc.district}</div>
    <div><b>Revenue Division:</b> {loc.revenue_division}</div>
    <div><b>Taluk:</b> {loc.taluk}</div>
    <div><b>Village:</b> {loc.village}</div>
  </Box>
)

export function CricketLadderHub({ event, myTeam, isTeamLeader, reload }: Props) {
  const navigate = useNavigate()
  const [series, setSeries] = useState<LadderSeries | null>(null)
  const [allSeries, setAllSeries] = useState<LadderSeries[]>([])
  // Remember the open tournament / tab / level, so Back from a Team History page lands where you were.
  const memKey = `v2l-ladder-${event.id}`
  const mem = useMemo<{ pickedId?: number | null; tab?: string; level?: LadderLevel }>(() => {
    try { return JSON.parse(sessionStorage.getItem(memKey) || '{}') } catch { return {} }
  }, [memKey])
  const [pickedId, setPickedId] = useState<number | null>(mem.pickedId ?? null)
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState<LadderOverview | null>(null)
  const [mine, setMine] = useState<LadderEntryResponse | null>(null)
  const [regStatus, setRegStatus] = useState<'pending' | 'approved' | 'rejected' | null>(null)
  const [regLoc, setRegLoc] = useState<TeamLocation | null>(null)
  const [tab, setTab] = useState<HubTab>(mem.tab === 'standings' ? mem.tab : 'play')
  const [level, setLevel] = useState<LadderLevel>(mem.level ?? 'village')
  useEffect(() => { try { sessionStorage.setItem(memKey, JSON.stringify({ pickedId, tab, level })) } catch { /* private mode */ } }, [memKey, pickedId, tab, level])
  const [standings, setStandings] = useState<LadderStandings | null>(null)
  const [topFour, setTopFour] = useState<LadderTopFour | null>(null)
  const [challenges, setChallenges] = useState<LadderChallenge[]>([])
  const [busy, setBusy] = useState(false)
  const [target, setTarget] = useState<OpponentOption | null>(null)
  const [form, setForm] = useState({ message: '', venue: '', date: '', time: '' })
  const [declineFor, setDeclineFor] = useState<LadderChallenge | null>(null)
  const [declineReason, setDeclineReason] = useState('')
  const [openMatch, setOpenMatch] = useState<MatchItem | null>(null)
  // Only this team's matches and the 30 latest of the tournament are downloaded - never the whole list.
  const [myMatchList, setMyMatchList] = useState<MatchItem[]>([])
  const [recentMatches, setRecentMatches] = useState<MatchItem[]>([])

  // ── data ────────────────────────────────────────────────────────────
  const refresh = useCallback(async (seriesId: number) => {
    const [ov, entry, ch] = await Promise.all([
      getLadderOverview(seriesId),
      myTeam ? getLadderEntry(seriesId, myTeam.id).catch(() => null) : Promise.resolve(null),
      myTeam ? getLadderChallenges(seriesId).catch(() => [] as LadderChallenge[]) : Promise.resolve([] as LadderChallenge[]),
    ])
    setOverview(ov)
    setMine(entry)
    if (myTeam && !entry?.joined) {
      const regs = await getMyRegistrations(seriesId).catch(() => [])
      const mineReg = regs.find(r => r.team === myTeam.id)
      setRegStatus(mineReg?.status ?? null)
      setRegLoc(mineReg?.location ?? null)
    } else setRegStatus(null)
    setChallenges(ch)
  }, [myTeam])

  useEffect(() => {
    let live = true
    setLoading(true)
    getLadderSeries(event.id)
      .then(async list => {
        if (!live) return
        // Tournaments are listed as cards first (running one on top); tapping a card opens it.
        setAllSeries(list)
        const s = list.find(x => x.id === pickedId) ?? null      // null = show the tournament cards
        setSeries(s)
        if (s) await refresh(s.id)
      })
      .catch(console.error)
      .finally(() => live && setLoading(false))
    return () => { live = false }
  }, [event.id, refresh, pickedId])

  useEffect(() => {
    if (!series) return
    if (tab === 'standings') {
      // Your own pool first (one table), other levels capped to 40 pools so the page stays fast.
      const own = entry && entry.level === level ? entry.location_id : undefined
      getLadderStandings(series.id, level, own, 40).then(setStandings).catch(console.error)
    }
    if (tab === 'matches') {
      getMatches(event.id, undefined, undefined, series.id, { limit: 30 }).then(setRecentMatches).catch(console.error)
      if (myTeam) getMatches(event.id, undefined, undefined, series.id, { team: myTeam.id, limit: 50 }).then(setMyMatchList).catch(console.error)
    }
    if (tab === 'top4') getLadderTopFour(series.id).then(setTopFour).catch(console.error)
  }, [series, tab, level, mine, myTeam?.id, event.id])

  const afterChange = async () => {
    if (series) await refresh(series.id)
    await reload()
  }

  // ── actions ─────────────────────────────────────────────────────────
  const act = async (fn: () => Promise<unknown>, ok: string, fail: string) => {
    setBusy(true)
    try { await fn(); toast.success(ok); await afterChange() } catch (e) { toast.error(apiErrorText(e, fail)) } finally { setBusy(false) }
  }

  const isLevel = !!series?.hierarchy_level
  const join = () => myTeam && series && act(
    () => joinLadder(series.id, myTeam.id),
    isLevel ? 'Registered. Waiting for the admin to approve your team.' : 'Your team is on the ladder at Village level.',
    isLevel ? 'Could not register the team.' : 'Could not join the ladder.')

  const send = async () => {
    if (!myTeam || !target) return
    setBusy(true)
    try {
      await sendLadderChallenge({
        challenger_team: myTeam.id, opponent_team: target.team, event: event.id, series: series?.id,
        message: form.message.trim() || undefined, venue: form.venue.trim() || undefined,
        proposed_date: form.date || undefined, proposed_time: form.time || undefined,
      })
      toast.success(`Challenge sent to ${target.team_name}.`)
      setTarget(null); setForm({ message: '', venue: '', date: '', time: '' })
      await afterChange()
    } catch (e) { toast.error(apiErrorText(e, 'Could not send the challenge.')) } finally { setBusy(false) }
  }

  // ── derived ─────────────────────────────────────────────────────────
  const entry = mine?.entry ?? null
  const topN = series?.top_rank_cutoff ?? 4
  const incoming = challenges.filter(c => c.status === 'pending' && myTeam && c.opponent_team === myTeam.id)
  const outgoing = challenges.filter(c => c.status === 'pending' && myTeam && c.challenger_team === myTeam.id)
  const history = challenges.filter(c => c.status !== 'pending')
  const myMatches = myMatchList
  const ladderMatches = recentMatches

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>

  const header = (
    <Box className="v2l-ux-hero" sx={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 55%, #0ea5e9 130%)', color: 'white', borderRadius: 4, p: { xs: 2, sm: 3.5 }, mb: 3 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/app/games')} sx={{ color: 'rgba(255,255,255,.8)', mb: 1, textTransform: 'none' }}>All games</Button>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <SportsCricketIcon sx={{ fontSize: 40 }} />
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>{series?.name ?? event.name}</Typography>
          <Typography sx={{ opacity: 0.85, fontSize: 14 }}>
            {series?.hierarchy_level
              ? (series.hierarchy_level === 'district'
                  ? `${series.hierarchy_level_display} · ${series.place_name} — the team at the top of the table is the District Champion`
                  : `${series.hierarchy_level_display} · ${series.place_name} — teams move up when they reach the points target`)
              : 'Village → Taluk → Revenue Division → District → Zone → Tamil Nadu — the State top four win'}
          </Typography>
        </Box>
      </Stack>
      {series && (
        <Typography sx={{ mt: 1.5, fontSize: 14, fontWeight: 700 }}>
          {series.prize_available
            ? `🏆 Prize: ${series.prize_title}${series.prize_details ? ` — ${series.prize_details}` : ''}`
            : 'No prize for this tournament'}
        </Typography>
      )}
      <Button size="small" onClick={() => setPickedId(null)} sx={{ mt: 1.5, color: 'white', textTransform: 'none', bgcolor: 'rgba(255,255,255,.15)' }}>
        ← All tournaments
      </Button>
      {series?.hierarchy_level && ['village', 'taluk', 'revenue_division', 'district'].includes(series.hierarchy_level) && (
        <Box className="v2l-ux-steps" aria-label="Tournament rounds">
          {[['village', 'Village'], ['taluk', 'Taluk'], ['revenue_division', 'Revenue Division'], ['district', 'District']].map(([k, label], i, all) => {
            const idx = all.findIndex(x => x[0] === series.hierarchy_level)
            return (
              <React.Fragment key={k}>
                <Box className={`v2l-ux-step ${i < idx ? 'done' : i === idx ? 'now' : ''}`}>
                  <span className="dot">{i < idx ? '✓' : i + 1}</span><span className="lbl">{label}</span>
                </Box>
                {i < all.length - 1 && <span className="v2l-ux-arrow">›</span>}
              </React.Fragment>
            )
          })}
        </Box>
      )}
      {overview && !series?.hierarchy_level && (
        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', rowGap: 1 }}>
          {overview.levels.map(l => (
            <Chip key={l.level} size="small" label={`${l.label}${l.level === 'state' ? '' : ` · ${l.target_points} pts`} · ${l.teams}`}
              sx={{ bgcolor: entry?.level === l.level ? '#fbbf24' : 'rgba(255,255,255,.15)', color: entry?.level === l.level ? '#1f2937' : 'white', fontWeight: 700 }} />
          ))}
        </Stack>
      )}
    </Box>
  )

  if (!series) {
    const ordered = [...allSeries].sort((a, b) => Number(!!a.finalized_at) - Number(!!b.finalized_at) || b.id - a.id)
    return (
      <Box className="v2l-cricket-page v2l-ux" sx={{ maxWidth: 960, mx: 'auto', p: { xs: 1.5, sm: 3 } }}>
        {header}
        {ordered.length === 0 ? <Empty text="The admin has not created the cricket tournament yet. Check back soon." /> : (
          <>
            {ordered.some(t => t.hierarchy_level) && <TournamentStructureCard eventId={event.id} onOpen={setPickedId} />}
            <Typography sx={{ fontWeight: 800, mb: 1.5 }}>Cricket tournaments</Typography>
            {myTeam && isIncomplete(myTeam) && (
              <Alert severity="warning" sx={{ mb: 2 }}
                action={isTeamLeader ? <Button size="small" variant="contained" color="warning" onClick={() => navigate(`/app/games/teams/${myTeam.id}`)}>Continue Registration</Button> : undefined}>
                Your team "{myTeam.name}" is not registered yet ({myTeam.registration_progress?.members_added ?? 0} of {myTeam.registration_progress?.members_required ?? 15} members added).
                Add all 15 members and submit the registration to join a tournament.
              </Alert>
            )}
            {!myTeam && (
              <Alert severity="info" sx={{ mb: 2 }}
                action={<Button size="small" variant="contained" onClick={() => navigate(`/app/games/${event.id}/create-team`)}>Create team</Button>}>
                Step 1: create your team. Step 2: open a tournament and join it. Step 3: challenge teams in your area.
              </Alert>
            )}
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
              {ordered.map(t => (
                <Card key={t.id} onClick={() => setPickedId(t.id)}
                  sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none', cursor: 'pointer', '&:hover': { borderColor: '#1d4ed8' } }}>
                  <CardContent>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'start' }} spacing={1}>
                      <Typography sx={{ fontWeight: 800 }}>{t.name}</Typography>
                      <Chip size="small" color={t.finalized_at ? 'default' : 'success'} label={t.finalized_at ? (t.is_championship_final ? 'Champion crowned' : t.hierarchy_level && t.hierarchy_level !== 'state' ? 'Qualified' : 'Finished') : 'Running'} />
                    </Stack>
                    <Typography variant="caption" sx={{ display: 'block', mt: 0.5, fontWeight: 700, color: '#1d4ed8' }}>
                      {t.hierarchy_level ? `${t.hierarchy_level_display} · ${t.place_name}` : 'Whole Tamil Nadu ladder'}
                    </Typography>
                    {t.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{t.description}</Typography>}
                    <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1 }}>
                      <Chip size="small" variant="outlined" label={`${t.teams_count ?? 0} teams`} />
                      {t.overs ? <Chip size="small" variant="outlined" label={`${t.overs} overs`} /> : null}
                      <Chip size="small" color={t.prize_available ? 'warning' : 'default'}
                        label={t.prize_available ? `🏆 ${t.prize_title}` : 'No prize'} />
                    </Stack>
                    {t.prize_available && t.prize_details && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>{t.prize_details}</Typography>
                    )}
                    <Button size="small" variant="contained" sx={{ mt: 1.5, textTransform: 'none' }}>
                      {t.finalized_at ? 'View results' : 'Open'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </>
        )}
      </Box>
    )
  }

  // ── my team card ────────────────────────────────────────────────────
  const progress = entry && !(isLevel && entry.level === 'district') && entry.level !== 'state' && entry.target > 0 ? Math.min(100, Math.round((entry.points / entry.target) * 100)) : 100
  const myCard = !myTeam ? (
    <Alert severity="info" action={<Button size="small" variant="contained" onClick={() => navigate(`/app/games/${event.id}/create-team`)}>Create team</Button>}>
      Create or join a team to play. A team is placed on the ladder by its leader's village.
    </Alert>
  ) : isIncomplete(myTeam) ? (
    <Panel>
      <Typography sx={{ fontWeight: 800 }}>{myTeam.name}</Typography>
      <Alert severity="warning" sx={{ my: 1 }}>
        Your team registration is incomplete ({myTeam.registration_progress?.members_added ?? 0} of {myTeam.registration_progress?.members_required ?? 15} members added).
        A team can join a tournament, be approved, qualify or play only after all 15 members (11 players + 4 substitutes) are added and the registration is submitted.
      </Alert>
      {isTeamLeader
        ? <Button variant="contained" color="warning" onClick={() => navigate(`/app/games/teams/${myTeam.id}`)}>Continue Registration</Button>
        : <Typography variant="caption" color="text.secondary">Your team leader needs to finish the registration.</Typography>}
    </Panel>
  ) : !mine?.joined ? (
    <Panel>
      <Typography sx={{ fontWeight: 800 }}>{myTeam.name}</Typography>
      {mine && mine.village_linked === false
        ? <Alert severity="warning" sx={{ mt: 1 }}>Your profile has no village, so your team cannot be placed on the ladder. Add your village in your profile first.</Alert>
        : series?.finalized_at
          ? <Alert severity="info" sx={{ mt: 1 }}>
              This tournament has finished, so registration is closed. Go back to <b>All tournaments</b> and open a tournament that is still running to register your team.
            </Alert>
        : isLevel && series?.qualification_only
          ? <Typography color="text.secondary" sx={{ my: 1 }}>
              This is the {series?.hierarchy_level_display?.toLowerCase()} tournament ({series?.place_name}). Teams enter it by
              qualifying from the level below, so there is nothing to register here. Play the earlier level to get in.
            </Typography>
        : isLevel
          ? <Typography color="text.secondary" sx={{ my: 1 }}>
              {regStatus === 'pending' ? 'Registered — waiting for the admin to approve your team.'
                : regStatus === 'rejected' ? 'The admin rejected your registration. You can apply again.'
                : `Register your team for this ${series?.hierarchy_level_display?.toLowerCase()} tournament (${series?.place_name}). Every eligible team of the area can play each other. The admin approves it.`}
            </Typography>
          : <Typography color="text.secondary" sx={{ my: 1 }}>Your team is not on the ladder yet. It starts at <b>Village level</b> with 0 points.</Typography>}
      {isLevel && <LocationBlock loc={regLoc} teamName={myTeam.name} />}
      {isTeamLeader && (series?.qualification_only || series?.finalized_at)
        ? null
        : isTeamLeader
        ? <Button variant="contained" disabled={busy || mine?.village_linked === false || regStatus === 'pending'} onClick={join}>
            {isLevel ? (regStatus === 'pending' ? 'Waiting for approval' : regStatus === 'rejected' ? 'Apply again' : 'Register team') : 'Join the ladder'}
          </Button>
        : <Typography variant="caption" color="text.secondary">Your team leader registers the team.</Typography>}
    </Panel>
  ) : entry && (
    <Panel>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{myTeam.name}</Typography>
          {isLevel && <LocationBlock loc={entry.location} teamName={myTeam.name} />}
          <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: 'wrap', rowGap: 0.5 }}>
            <Chip size="small" color="primary" label={`${entry.level_display}${series?.hierarchy_level ? ` · ${series.place_name}` : entry.location_name ? ` · ${entry.location_name}` : ''}`} />
            <Chip size="small" color={entry.top_four ? 'success' : 'default'} label={entry.promoted ? 'Promoted' : `Rank ${entry.rank} of ${entry.pool_size}${entry.top_four ? ` · Top ${topN}` : ''}`} />
            <Chip size="small" icon={<ConfirmationNumberOutlinedIcon />} variant="outlined"
              label={entry.tickets.unlimited ? `Tickets: unlimited (${entry.tickets.used} used)` : `Tickets left: ${entry.tickets.remaining}/${entry.tickets.limit}`} />
          </Stack>
        </Box>
        <Typography variant="body2" color="text.secondary">
          P {entry.played} · W {entry.won} · L {entry.lost} · NRR {entry.nrr.toFixed(2)}
        </Typography>
      </Stack>
      <Box sx={{ mt: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{entry.points} points</Typography>
          <Typography variant="body2" color="text.secondary">
            {entry.promoted ? 'Qualified for the next level' : isLevel && entry.level === 'district' ? 'Final level — District Championship' : entry.level === 'state' ? 'At the final level — climb into the top four' : `${entry.points_to_target} to reach ${entry.next_level_display}`}
          </Typography>
        </Stack>
        <LinearProgress variant="determinate" value={progress} sx={{ height: 10, borderRadius: 5, mt: 0.5 }} />
      </Box>
      {entry.promoted && <Alert severity="success" sx={{ mt: 2 }} action={entry.promoted_to_series ? <Button color="inherit" size="small" onClick={() => { setPickedId(entry.promoted_to_series!); setTab('play') }}>Open next level</Button> : undefined}>Your team has moved up. Your points and match history are retained.</Alert>}
      {entry.waiting_for_zone && <Alert severity="warning" sx={{ mt: 2 }}>Your district has no zone (North/South/East/West) yet. You will move up as soon as the admin assigns one.</Alert>}
      {entry.has_unplayed_match && <Alert severity="info" sx={{ mt: 2 }}>You have a match waiting to be played — finish it before challenging again.</Alert>}
    </Panel>
  )

  // ── tabs ────────────────────────────────────────────────────────────
  const playTab = entry?.promoted ? <Empty text="Your team has moved up. Open your next tournament to challenge teams." /> : !entry ? <Empty text="Join the ladder to see who you can challenge." /> : (
    <Stack spacing={1.5}>
      <Alert severity="info" icon={false} sx={{ fontSize: 13 }}>
        Top {topN} teams challenge each other free. A team outside the top {topN} needs a <b>ticket</b> to challenge a top-{topN} team —
        and if it wins it earns <b>×{series.upset_multiplier} points</b>. The same two teams can meet once every {series.rematch_cooldown_days} days.
      </Alert>
      {(mine?.opponents ?? []).length === 0 && <Empty text="No other team in your pool yet." />}
      {(mine?.opponents ?? []).map(o => (
        <Card key={o.team} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
          <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 800, width: 36 }}>#{o.rank}</Typography>
            <Box sx={{ flex: 1, minWidth: 180 }}>
              <Typography sx={{ fontWeight: 700 }}>{o.team_name}
                {o.top_four && <Chip size="small" color="success" label={`Top ${topN}`} sx={{ ml: 1, height: 18, fontSize: 11 }} />}
              </Typography>
              <Typography variant="caption" color="text.secondary">{o.points} pts · P {o.played} W {o.won} L {o.lost} · Leader {o.team_leader_name}</Typography>
              {!o.can_challenge && <Typography variant="caption" sx={{ display: 'block', color: '#b45309' }}>{o.reason}</Typography>}
            </Box>
            {o.can_challenge && (
              <Chip size="small" variant="outlined" color={o.ticket_required ? 'warning' : 'success'} label={o.ticket_required ? '1 ticket' : 'Free'} />
            )}
            {isTeamLeader && (
              <Button variant="contained" size="small" disabled={!o.can_challenge || busy} onClick={() => setTarget(o)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                Challenge
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </Stack>
  )

  const challengeLine = (c: LadderChallenge) => {
    const mineSent = myTeam?.id === c.challenger_team
    return (
      <Card key={c.id} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
        <CardContent>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography sx={{ fontWeight: 700 }}>{mineSent ? `You → ${c.opponent_team_name}` : `${c.challenger_team_name} → You`}</Typography>
              <Typography variant="caption" color="text.secondary">
                {c.ladder_level_display || 'Ladder'} · rank #{c.challenger_rank ?? '–'} vs #{c.opponent_rank ?? '–'}
                {c.ticket_required ? ` · ticket ${c.ticket_consumed ? 'used' : 'refunded'}` : ' · no ticket'}
                {c.expires_at && c.status === 'pending' ? ` · reply by ${fmtDate(c.expires_at)}` : ''}
              </Typography>
              {c.message && <Typography variant="body2" sx={{ mt: 0.5 }}>“{c.message}”</Typography>}
            </Box>
            {c.status === 'pending' && !mineSent && isTeamLeader && (
              <Stack direction="row" spacing={1}>
                <Button size="small" variant="contained" disabled={busy} onClick={() => act(() => answerLadderChallenge(c.id, true), 'Challenge accepted — the match is scheduled.', 'Could not accept.')}>Accept</Button>
                <Button size="small" variant="outlined" color="error" disabled={busy} onClick={() => { setDeclineFor(c); setDeclineReason('') }}>Decline</Button>
              </Stack>
            )}
            {c.status === 'pending' && mineSent && isTeamLeader && (
              <Button size="small" variant="outlined" disabled={busy} onClick={() => act(() => withdrawLadderChallenge(c.id), 'Challenge withdrawn.', 'Could not withdraw.')}>Withdraw</Button>
            )}
            {c.status !== 'pending' && (
              <Chip size="small" color={c.status === 'approved' ? 'success' : 'default'}
                label={c.status === 'approved' ? 'Accepted' : c.closed_reason || c.status} />
            )}
          </Stack>
        </CardContent>
      </Card>
    )
  }

  const challengesTab = !myTeam ? <Empty text="Join a team to send and receive challenges." /> : (
    <Stack spacing={1.5}>
      {incoming.length === 0 && outgoing.length === 0 && history.length === 0 && <Empty text="No challenges yet." />}
      {incoming.length > 0 && <Typography sx={{ fontWeight: 800 }}>Waiting for your answer</Typography>}
      {incoming.map(challengeLine)}
      {outgoing.length > 0 && <Typography sx={{ fontWeight: 800 }}>Sent — waiting for a reply</Typography>}
      {outgoing.map(challengeLine)}
      {history.length > 0 && <Typography sx={{ fontWeight: 800 }}>History</Typography>}
      {history.map(challengeLine)}
    </Stack>
  )

  const matchCard = (m: MatchItem) => (
    <Card key={m.id} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Box>
          <Typography sx={{ fontWeight: 700 }}>{m.team_a_name} <span style={{ color: '#94a3b8' }}>vs</span> {m.team_b_name}</Typography>
          <Typography variant="caption" color="text.secondary">{m.date} {m.time} · {m.venue}</Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          {m.ladder_level_display && <Chip size="small" label={m.ladder_level_display} />}
          {m.ladder_upset && <Chip size="small" color="warning" label="Upset · double points" />}
          <Chip size="small" color={m.status === 'completed' ? 'success' : m.status === 'live' ? 'error' : 'info'} label={m.status} />
          {m.status === 'completed' && <Typography sx={{ fontWeight: 700 }}>{m.team_a_score ?? '-'} : {m.team_b_score ?? '-'}</Typography>}
          {m.can_manage && m.status !== 'completed' && m.status !== 'cancelled' && (
            <Button size="small" variant="contained" color="error" startIcon={<LiveTvOutlinedIcon />} onClick={() => navigate(`/app/games/matches/${m.id}/live-score`)} sx={{ textTransform: 'none' }}>Live Score</Button>
          )}
          {(m.status === 'completed' || m.status === 'live') && <Button size="small" onClick={() => setOpenMatch(m)} sx={{ textTransform: 'none' }}>Scorecard</Button>}
        </Stack>
      </CardContent>
    </Card>
  )

  const matchesTab = (
    <Stack spacing={1.5}>
      {myMatches.length > 0 && <Typography sx={{ fontWeight: 800 }}>My matches</Typography>}
      {myMatches.map(matchCard)}
      <Typography sx={{ fontWeight: 800 }}>All ladder matches</Typography>
      {ladderMatches.length === 0 ? <Empty text="No match yet — one is created the moment a challenge is accepted." /> : ladderMatches.map(matchCard)}
    </Stack>
  )

  const areaSeries = !!series.hierarchy_level && series.hierarchy_level !== 'state'
  const standingsTab = (
    <Stack spacing={2}>
      {areaSeries && (
        <Box className="v2l-ux-howto">
          <b>How to read this</b>
          <span>Teams move up immediately at <b>10, 20 and 30 cumulative points</b>. The active Top 4 is used for direct battle tickets, not qualification.</span>
        </Box>
      )}
      <ToggleButtonGroup size="small" exclusive value={level} onChange={(_, v) => v && setLevel(v)} sx={{ flexWrap: 'wrap' }}>
        {LADDER_LEVELS.filter(l => !areaSeries || (l.value !== 'zone' && l.value !== 'state')).map(l => <ToggleButton key={l.value} value={l.value} sx={{ textTransform: 'none' }}>{l.label}</ToggleButton>)}
      </ToggleButtonGroup>
      {!standings ? <CircularProgress size={22} /> : (standings.levels[0]?.pools ?? []).length === 0
        ? <Empty text="No teams at this level yet." />
        : standings.levels[0].pools.map(p => (
          <Box key={String(p.location_id)}>
            <Typography sx={{ fontWeight: 800, mb: 0.5 }}>{p.location_name}
              <Typography component="span" variant="caption" color="text.secondary"> · {p.size} team{p.size === 1 ? '' : 's'} · {p.is_final || standings.levels[0].level === 'state' ? 'finish line' : `target ${standings.levels[0].target_points} pts`}</Typography>
            </Typography>
            {areaSeries && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
                {p.is_final
                  ? 'The team at the top of this table is the District Champion'
                  : `${standings.levels[0].target_points} points → ${p.next_series_name ?? p.next_level_display ?? 'next level'} · ${p.promoted_count ?? 0} promoted${p.closed ? ' (closed)' : ''}`}
              </Typography>
            )}
            {areaSeries && p.is_final && p.closed && p.teams[0] && (
              <Alert severity="success" icon={<EmojiEventsOutlinedIcon />} sx={{ mb: 1 }}
                action={<Button color="inherit" size="small" onClick={() => navigate(`/app/games/teams/${p.teams[0].team}/history`)}>View team history</Button>}>
                District Champion: <b>{p.teams[0].team_name}</b> ({p.teams[0].village})
              </Alert>
            )}
            <StandingsTable rows={p.teams} topN={standings.top_four_size} highlightTeam={myTeam?.id}
              cutoff={undefined} />
            {areaSeries && <Typography className="v2l-ux-legend">Won = a team earns points for every win · Run rate only separates teams that have the same points.</Typography>}
            {areaSeries && p.series != null && <PoolBestPlayers seriesId={series.id} pool={p.series} />}
          </Box>
        ))}
    </Stack>
  )

  const topFourTab = !topFour ? <CircularProgress size={22} /> : (
    <Stack spacing={2}>
      {topFour.finalized && <Alert severity="success" icon={<EmojiEventsOutlinedIcon />}>These are the final top {topFour.top_four_size} cricket teams of Tamil Nadu.</Alert>}
      {topFour.top_four.length === 0
        ? <Empty text="No team has reached the Tamil Nadu level yet." />
        : <StandingsTable rows={topFour.top_four} topN={topFour.top_four_size} highlightTeam={myTeam?.id} />}
      {topFour.others.length > 0 && (<><Typography variant="body2" color="text.secondary">Other teams at the State level</Typography>
        <StandingsTable rows={topFour.others} topN={topFour.top_four_size} highlightTeam={myTeam?.id} /></>)}
    </Stack>
  )

  const pending = incoming.length

  return (
    <Box className="v2l-cricket-page v2l-ux" sx={{ maxWidth: 960, mx: 'auto', p: { xs: 1.5, sm: 3 } }}>
      {header}
      {series.finalized_at && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {series.is_championship_final
            ? 'The District Level is complete — the team at the top is the District Champion.'
            : series.hierarchy_level
              ? `This tournament is complete — the qualified teams have moved on${series.next_series_name ? ` to ${series.next_series_name}` : ' to the next level'}.`
              : 'The tournament is complete — the Tamil Nadu top four are locked in.'}
        </Alert>
      )}
      <Box sx={{ mb: 3 }}>{myCard}</Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2, borderBottom: '1px solid #e2e8f0' }}>
        <Tab value="play" label="Play" sx={{ textTransform: 'none', fontWeight: 700 }} />
        {myTeam && <Tab value="area" label="My area" sx={{ textTransform: 'none', fontWeight: 700 }} />}
        <Tab value="challenges" label={pending ? `Challenges (${pending})` : 'Challenges'} sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="matches" label="Matches" sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="standings" label="Standings" sx={{ textTransform: 'none', fontWeight: 700 }} />
        {!series.hierarchy_level && <Tab value="top4" label="TN Top 4" sx={{ textTransform: 'none', fontWeight: 700 }} />}
      </Tabs>
      {tab === 'play' && playTab}
      {tab === 'area' && myTeam && (mine?.joined
        ? <LadderAreaTab seriesId={series.id} teamId={myTeam.id} refreshKey={mine?.entry?.level} />
        : <Empty text="Join the tournament to see the teams and players around you." />)}
      {tab === 'challenges' && challengesTab}
      {tab === 'matches' && matchesTab}
      {tab === 'standings' && standingsTab}
      {tab === 'top4' && topFourTab}

      <Dialog open={!!target} onClose={() => !busy && setTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>Challenge {target?.team_name}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {target?.ticket_required
              ? <Alert severity="warning">{target.team_name} is in the top {topN} and you are not, so this costs <b>1 ticket</b> (refunded if they decline or do not reply). If you win you earn ×{series.upset_multiplier} points.</Alert>
              : <Alert severity="success">No ticket needed for this challenge.</Alert>}
            <TextField size="small" label="Message (optional)" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} multiline minRows={2} />
            <TextField size="small" label="Preferred ground (optional)" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
            <Stack direction="row" spacing={1}>
              <TextField size="small" type="date" label="Date" slotProps={{ inputLabel: { shrink: true } }} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} fullWidth />
              <TextField size="small" type="time" label="Time" slotProps={{ inputLabel: { shrink: true } }} value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} fullWidth />
            </Stack>
            <Typography variant="caption" color="text.secondary">They can accept or decline. When they accept the match is scheduled straight away.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTarget(null)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={send} disabled={busy}>Send challenge</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!declineFor} onClose={() => setDeclineFor(null)} fullWidth maxWidth="xs">
        <DialogTitle>Decline {declineFor?.challenger_team_name}?</DialogTitle>
        <DialogContent>
          <TextField size="small" fullWidth label="Reason (optional)" value={declineReason} onChange={e => setDeclineReason(e.target.value)} sx={{ mt: 1 }} />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Declining ends this challenge; they can send a new one later.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeclineFor(null)}>Back</Button>
          <Button color="error" variant="contained" disabled={busy} onClick={async () => {
            const c = declineFor; if (!c) return
            await act(() => answerLadderChallenge(c.id, false, declineReason.trim()), 'Challenge declined.', 'Could not decline.')
            setDeclineFor(null)
          }}>Decline</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!openMatch} onClose={() => setOpenMatch(null)} fullWidth maxWidth="md">
        <DialogContent>{openMatch && <MatchScorecard match={openMatch} />}</DialogContent>
        <DialogActions><Button onClick={() => setOpenMatch(null)}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  )
}
