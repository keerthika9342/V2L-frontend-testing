import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Collapse, Container, Dialog, DialogActions, DialogContent, Stack, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { getMatch } from '../../api/games'
import type { MatchItem } from '../../api/games'
import { getTeamHistory, type TeamHistory, type TeamJourneyRow, type TeamMatchRow, type TeamRecord } from '../../api/cricketLadder'
import './cricketUx.css'
import { MatchScorecard } from './MatchScorecard'

// A team's complete history - totals, achievements, tournament journey, squad figures and results.
// Everything comes from /events/teams/<id>/history/ (real completed matches), nothing is typed in.

const fmtDate = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''
const cardSx = { borderRadius: 3, border: '1px solid #dbe6f3', boxShadow: '0 6px 18px rgba(15,40,74,.06)' }
const th = { p: 1, textAlign: 'center' as const, fontWeight: 700 }
const statusColor = (s: TeamJourneyRow['status']) => s === 'champion' ? 'warning' : s === 'qualified' ? 'success' : s === 'running' ? 'info' : 'default'
const dotColor = (j: TeamJourneyRow) => !j.reached ? '#cbd5e1' : j.status === 'champion' ? '#ca8a04' : j.status === 'qualified' ? '#16a34a' : j.status === 'running' ? '#2563eb' : '#64748b'

const Row: React.FC<{ children: React.ReactNode; sx?: object }> = ({ children, sx }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', ...sx }}>{children}</Box>
)

const Tile: React.FC<{ label: string; value: React.ReactNode; sub?: string; accent?: string }> = ({ label, value, sub, accent }) => (
  <Card sx={cardSx}><CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{label}</Typography>
    <Typography sx={{ fontWeight: 800, fontSize: 26, lineHeight: 1.2, color: accent }}>{value}</Typography>
    {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
  </CardContent></Card>
)

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Box><Typography sx={{ fontWeight: 800, mb: 1 }}>{title}</Typography>{children}</Box>
)

const resultLine = (m: TeamMatchRow, me: string) =>
  m.result_text ? (/^won/i.test(m.result_text) ? `${m.result === 'won' ? me : m.opponent} ${m.result_text.charAt(0).toLowerCase()}${m.result_text.slice(1)}` : m.result_text) : ''

const MatchLine: React.FC<{ m: TeamMatchRow; me: string; onOpen: (id: number) => void; onTeam: (id: number) => void }> = ({ m, me, onOpen, onTeam }) => (
  <Row sx={{ py: 0.75, borderTop: '1px solid #f1f5f9', cursor: 'pointer', '&:hover': { bgcolor: '#f8fafc' } }}>
    <Box sx={{ display: 'contents' }} onClick={() => onOpen(m.match)}>
      <Chip size="small" color={m.result === 'won' ? 'success' : m.result === 'lost' ? 'error' : 'default'} label={m.result === 'won' ? 'W' : m.result === 'lost' ? 'L' : 'T'} sx={{ width: 34 }} />
      <Box sx={{ flex: 1, minWidth: 150 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>vs <Box component="span" role="link" sx={{ color: 'primary.main', textDecoration: 'underline' }}
          onClick={e => { e.stopPropagation(); onTeam(m.opponent_id) }}>{m.opponent}</Box></Typography>
        <Typography variant="caption" color="text.secondary">{fmtDate(m.date)}{m.result_text ? ` · ${resultLine(m, me)}` : ''}</Typography>
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{m.own_score ?? '-'} – {m.opponent_score ?? '-'}</Typography>
    </Box>
  </Row>
)

const Stage: React.FC<{ j: TeamJourneyRow; me: string; last: boolean; onOpen: (id: number) => void; onTeam: (id: number) => void }> = ({ j, me, last, onOpen, onTeam }) => {
  const [open, setOpen] = useState(false)
  return (
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20, flexShrink: 0 }}>
        <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: dotColor(j), border: '3px solid #fff', boxShadow: `0 0 0 2px ${dotColor(j)}`, mt: 0.5 }} />
        {!last && <Box sx={{ flex: 1, width: 2, bgcolor: j.reached ? '#cbd5e1' : '#e2e8f0', my: 0.5 }} />}
      </Box>
      <Card sx={{ ...cardSx, flex: 1, mb: 1.5, opacity: j.reached ? 1 : 0.65, borderStyle: j.reached ? 'solid' : 'dashed' }}>
        <CardContent sx={{ py: 1.25, '&:last-child': { pb: 1.25 } }}>
          <Row>
            <Box sx={{ flex: 1, minWidth: 200 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>LEVEL {j.order}{j.is_start ? ' · STARTED HERE' : ''}</Typography>
              <Typography sx={{ fontWeight: 800 }}>{j.level_display}</Typography>
              {j.reached && <Typography variant="caption" color="text.secondary">{j.series_name}</Typography>}
            </Box>
            <Chip size="small" color={statusColor(j.status) as any} label={j.status_display} />
          </Row>
          {!j.reached && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{j.note}</Typography>}
          {j.reached && (
            <>
              <Row sx={{ mt: 1 }}>
                <Chip size="small" variant={j.entry_type === 'direct' ? 'filled' : 'outlined'} color={j.entry_type === 'direct' ? 'secondary' : 'primary'} label={j.entry_display} />
                {j.entered_from && <Typography variant="caption" color="text.secondary">
                  Finished #{j.entered_from.rank} in {j.entered_from.series_name} · {fmtDate(j.entered_from.qualified_at)}</Typography>}
                {j.entry_type === 'direct' && <Typography variant="caption" color="text.secondary">
                  {j.registration ? `Registration ${j.registration.status} · ${fmtDate(j.registration.submitted_at)}` : 'No qualification from a lower level'}</Typography>}
              </Row>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {j.rank ? <b>#{j.rank} of {j.teams} · </b> : null}{j.played} played · {j.won}W {j.lost}L{j.tied ? ` ${j.tied}T` : ''} · {j.points} pts · {j.total_runs} runs · avg {j.average_score}
                {j.highest_score ? ` · high ${j.highest_score.score}` : ''}
              </Typography>
              {j.qualified_to && <Typography variant="body2" sx={{ mt: 0.5, color: '#15803d', fontWeight: 600 }}>
                ➜ Qualified for {j.qualified_to.series_name} (finished #{j.qualified_to.rank}){j.qualified_to.qualified_at ? ` · ${fmtDate(j.qualified_to.qualified_at)}` : ''}</Typography>}
              {!j.qualified_to && j.status === 'finished' && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Did not qualify for the next level.</Typography>}
              {j.in_qualifying_position && <Typography variant="body2" color="info.main" sx={{ mt: 0.5 }}>Currently in a qualifying position - moves up when the admin finalizes this level.</Typography>}
              {!!j.matches?.length && (
                <>
                  <Button size="small" onClick={() => setOpen(o => !o)} sx={{ textTransform: 'none', mt: 0.5, px: 0 }}>{open ? 'Hide' : 'Show'} {j.matches.length} matches</Button>
                  <Collapse in={open} unmountOnExit><Box>{j.matches.map(m => <MatchLine key={m.match} m={m} me={me} onOpen={onOpen} onTeam={onTeam} />)}</Box></Collapse>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  )
}

const RecordRow: React.FC<{ label: string; r: TeamRecord }> = ({ label, r }) => (
  <Box component="tr" sx={{ borderTop: '1px solid #e2e8f0' }}>
    <Box component="td" sx={{ p: 1, fontWeight: 700 }}>{label}</Box>
    {[r.played, r.won, r.lost, `${r.win_percentage}%`, r.total_runs, r.average_score, r.highest_score?.score ?? '-'].map((v, i) => <Box component="td" key={i} sx={{ p: 1, textAlign: 'center' }}>{v}</Box>)}
  </Box>
)

export function TeamHistoryPage() {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const [h, setH] = useState<TeamHistory | null>(null)
  const [error, setError] = useState('')
  const [match, setMatch] = useState<MatchItem | null>(null)

  useEffect(() => {
    setH(null); setError('')
    getTeamHistory(Number(teamId)).then(setH).catch(e => setError(e?.response?.status === 404 ? (e?.response?.data?.code === 'team_not_found' ? 'This team does not exist.' : 'The team history service was not found on the server (404). Make sure the backend has the /api/events/teams/<id>/history/ route and is restarted.') : `Could not load the team history${e?.response?.status ? ` (server error ${e.response.status})` : ' (cannot reach the server)'}.`))
  }, [teamId])

  const openMatch = (id: number) => getMatch(id).then(setMatch).catch(() => {})

  if (error) return <Container maxWidth="md" sx={{ py: 3 }}><Alert severity="error">{error}</Alert></Container>
  if (!h) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>
  const s = h.summary
  const t = h.team
  const place = [t.village, t.taluk && `${t.taluk} Taluk`, t.revenue_division, t.district && `${t.district} District`].filter(Boolean).join(' · ')

  return (
    <Container className="v2l-cricket-page v2l-ux" maxWidth="md" sx={{ py: { xs: 1.5, sm: 3 } }}>
      <Stack spacing={2.5}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>Back</Button>

        <Card sx={{ ...cardSx, background: t.is_champion ? 'linear-gradient(135deg,#fffbeb,#fef3c7)' : undefined, borderColor: t.is_champion ? '#fcd34d' : '#e2e8f0' }}>
          <CardContent>
            <Row>
              {t.is_champion && <EmojiEventsIcon sx={{ color: '#ca8a04', fontSize: 40 }} />}
              <Box sx={{ flex: 1, minWidth: 220 }}>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>{t.name}</Typography>
                <Typography variant="body2" color="text.secondary">{place}</Typography>
                <Typography variant="body2" color="text.secondary">Captain: {t.captain}</Typography>
              </Box>
              {t.is_champion && <Chip color="warning" icon={<EmojiEventsIcon />} label="District Champion" sx={{ fontWeight: 700 }} />}
            </Row>
            {t.description && <Typography variant="body2" sx={{ mt: 1 }}>{t.description}</Typography>}
          </CardContent>
        </Card>

        {s.played > 0 && (
          <Alert severity="info" icon={false} sx={{ borderRadius: 3, bgcolor: '#eff6ff', color: '#1e3a8a' }}>
            <b>{t.name}</b> has played <b>{s.played}</b> match{s.played === 1 ? '' : 'es'}: <b>{s.won}</b> won and <b>{s.lost}</b> lost ({s.win_percentage}% won).
            {h.path.started_level_display ? <> The team began in the <b>{h.path.started_level_display}</b> and is now at the <b>{h.path.current_level_display}</b>.</> : null}
          </Alert>
        )}
        {s.played === 0 ? <Alert severity="info">This team has not completed a match yet.</Alert> : (
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' } }}>
            <Tile label="MATCHES PLAYED" value={s.played} />
            <Tile label="WINS" value={s.won} accent="#15803d" />
            <Tile label="LOSSES" value={s.lost} accent="#b91c1c" sub={s.tied ? `${s.tied} tied` : undefined} />
            <Tile label="WIN RATE" value={`${s.win_percentage}%`} accent="#4338ca" />
            <Tile label="TOTAL RUNS SCORED" value={s.total_runs} sub={`${s.runs_conceded} conceded`} />
            <Tile label="AVERAGE SCORE PER MATCH" value={s.average_score} sub={`${s.average_conceded} conceded`} />
            <Tile label="HIGHEST SCORE" value={s.highest_score?.score ?? '-'} sub={s.highest_score ? `vs ${s.highest_score.against}` : undefined} />
            <Tile label="LOWEST SCORE" value={s.lowest_score?.score ?? '-'} sub={s.lowest_score ? `vs ${s.lowest_score.against}` : undefined} />
          </Box>
        )}

        {h.achievements.length > 0 && (
          <Section title="Tournament achievements">
            <Stack spacing={1}>
              {h.achievements.map((a, i) => (
                <Card key={i} sx={{ ...cardSx, bgcolor: a.icon === 'trophy' ? '#fffbeb' : undefined }}><CardContent sx={{ py: 1, '&:last-child': { pb: 1 } }}>
                  <Typography sx={{ fontWeight: 700 }}>{a.icon === 'trophy' ? '🏆 ' : a.icon === 'qualified' ? '✅ ' : a.icon === 'unbeaten' ? '💪 ' : a.icon === 'bat' || a.icon === 'win' ? '🏏 ' : '⭐ '}{a.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{a.detail}</Typography>
                </CardContent></Card>
              ))}
            </Stack>
          </Section>
        )}

        {h.path.started_level && (
          <Section title="Journey - level by level">
            <Alert severity="info" icon={false} sx={{ mb: 1.5 }}>
              Started at the <b>{h.path.started_level_display}</b> ({h.path.entered_directly ? 'Direct Entry' : 'qualified'}). {h.path.qualifications} qualification{h.path.qualifications === 1 ? '' : 's'} on the way; now at the <b>{h.path.current_level_display}</b> - {h.path.current_status}.
            </Alert>
            <Box>{h.journey.map((j, i) => <Stage key={j.level} j={j} me={t.name} last={i === h.journey.length - 1} onOpen={openMatch} onTeam={id => navigate(`/app/games/teams/${id}/history`)} />)}</Box>
          </Section>
        )}

        {(h.best.biggest_win || h.best.best_batting || h.best.best_bowling) && (
          <Section title="Best performances">
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
              {h.best.best_batting && <Tile label="BEST BATTING" value={`${h.best.best_batting.runs}${h.best.best_batting.not_out ? '*' : ''}`} sub={`${h.best.best_batting.name} · ${h.best.best_batting.balls} balls vs ${h.best.best_batting.against}`} />}
              {h.best.best_bowling && <Tile label="BEST BOWLING" value={`${h.best.best_bowling.wickets}/${h.best.best_bowling.runs}`} sub={`${h.best.best_bowling.name} vs ${h.best.best_bowling.against}`} />}
              {h.best.biggest_win && <Tile label="BIGGEST WIN" value={`by ${h.best.biggest_win.margin} runs`} sub={`${h.best.biggest_win.score}-${h.best.biggest_win.against_score} vs ${h.best.biggest_win.against}`} />}
            </Box>
          </Section>
        )}

        {Object.keys(h.by_level).length > 0 && (
          <Section title="Record by level">
            <Box sx={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 2 }}>
              <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <Box component="thead" sx={{ bgcolor: '#f8fafc', color: '#64748b', fontSize: 12 }}>
                  <tr><Box component="th" sx={{ ...th, textAlign: 'left' }}>Level</Box>{['P', 'W', 'L', 'Win %', 'Runs', 'Avg', 'High'].map(c => <Box component="th" key={c} sx={th}>{c}</Box>)}</tr>
                </Box>
                <tbody>
                  {Object.entries(h.by_level).map(([k, r]) => <RecordRow key={k} label={r.level_display ?? k} r={r} />)}
                  <RecordRow label="All levels" r={s} />
                </tbody>
              </Box>
            </Box>
          </Section>
        )}

        {(h.top_scorer || h.top_wicket_taker) && (
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            {h.top_scorer && <Tile label="TOP RUN SCORER" value={h.top_scorer.name} sub={`${h.top_scorer.runs} runs · highest ${h.top_scorer.highest} · SR ${h.top_scorer.strike_rate.toFixed(0)}`} />}
            {h.top_wicket_taker && <Tile label="TOP WICKET TAKER" value={h.top_wicket_taker.name} sub={`${h.top_wicket_taker.wickets} wickets${h.top_wicket_taker.economy != null ? ` · economy ${h.top_wicket_taker.economy.toFixed(1)}` : ''}`} />}
          </Box>
        )}

        {h.squad.length > 0 && (
          <Section title="Squad figures">
            <Box sx={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 2 }}>
              <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <Box component="thead" sx={{ bgcolor: '#f8fafc', color: '#64748b', fontSize: 12 }}>
                  <tr><Box component="th" sx={{ ...th, textAlign: 'left' }}>Player</Box>{['Mat', 'Runs', 'HS', 'SR', 'Wkts', 'Econ'].map(c => <Box component="th" key={c} sx={th}>{c}</Box>)}</tr>
                </Box>
                <tbody>
                  {h.squad.map(p => (
                    <Box component="tr" key={p.player_id} sx={{ borderTop: '1px solid #e2e8f0' }}>
                      <Box component="td" sx={{ p: 1 }}><b>{p.name}</b>{p.is_captain ? ' (C)' : ''}<Typography component="span" variant="caption" color="text.secondary"> {p.position}</Typography></Box>
                      {[p.matches, p.runs, p.highest, p.strike_rate ? p.strike_rate.toFixed(0) : '-', p.wickets, p.economy != null ? p.economy.toFixed(1) : '-'].map((v, i) => <Box component="td" key={i} sx={{ p: 1, textAlign: 'center' }}>{v}</Box>)}
                    </Box>
                  ))}
                </tbody>
              </Box>
            </Box>
          </Section>
        )}

        {h.recent_matches.length > 0 && (
          <Section title="Recent results">
            <Stack spacing={1}>
              {h.recent_matches.map(m => (
                <Card key={m.match} sx={{ ...cardSx, cursor: 'pointer', '&:hover': { bgcolor: '#f8fafc' } }} onClick={() => openMatch(m.match)}><CardContent sx={{ py: 1, '&:last-child': { pb: 1 } }}>
                  <Row>
                    <Chip size="small" color={m.result === 'won' ? 'success' : m.result === 'lost' ? 'error' : 'default'} label={m.result === 'won' ? 'Won' : m.result === 'lost' ? 'Lost' : 'Tied'} sx={{ width: 56 }} />
                    <Box sx={{ flex: 1, minWidth: 180 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14 }}>vs <Box component="span" role="link" sx={{ color: 'primary.main', textDecoration: 'underline' }}
                        onClick={e => { e.stopPropagation(); navigate(`/app/games/teams/${m.opponent_id}/history`) }}>{m.opponent}</Box></Typography>
                      <Typography variant="caption" color="text.secondary">{m.level_display} · {fmtDate(m.date)}{m.result_text ? ` · ${m.result_text}` : ''}</Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 800 }}>{m.own_score ?? '-'} – {m.opponent_score ?? '-'}</Typography>
                  </Row>
                </CardContent></Card>
              ))}
            </Stack>
          </Section>
        )}
      </Stack>

      <Dialog open={!!match} onClose={() => setMatch(null)} fullWidth maxWidth="md">
        <DialogContent>{match && <MatchScorecard match={match} />}</DialogContent>
        <DialogActions><Button onClick={() => setMatch(null)}>Close</Button></DialogActions>
      </Dialog>
    </Container>
  )
}
