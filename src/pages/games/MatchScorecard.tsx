import React, { useEffect, useState } from 'react'
import {
  Alert, Box, Chip, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material'
import type { InningsSummary, MatchItem } from '../../api/games'
import { getMatch } from '../../api/games'

// Full scoreboard for one match (Cricbuzz-style): result line, an innings
// switcher, the batting card with dismissals, extras / total, did-not-bat,
// fall of wickets and the bowling card. Shown for live and completed
// matches; a live match refreshes itself every 10 seconds.

const GREEN = '#2f8a6a'
const th = { fontWeight: 800, color: '#475569', py: 0.9, px: 1, whiteSpace: 'nowrap' as const }
const td = { py: 0.9, px: 1, whiteSpace: 'nowrap' as const }

const oversText = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`

export const MatchScorecard: React.FC<{ match: MatchItem }> = ({ match: initial }) => {
  const [match, setMatch] = useState(initial)
  const [tab, setTab] = useState<string | null>(null)

  useEffect(() => { setMatch(initial) }, [initial])
  useEffect(() => {
    if (match.status !== 'live') return
    const t = window.setInterval(() => { getMatch(match.id).then(setMatch).catch(() => {}) }, 10000)
    return () => window.clearInterval(t)
  }, [match.id, match.status])

  const cr = match.cricket
  if (!cr?.active || !cr.innings || Object.keys(cr.innings).length === 0) {
    if (match.status === 'completed' && match.team_a_score != null && match.team_b_score != null) {
      return (
        <Box sx={{ p: 1.5, bgcolor: '#f8fafc', borderRadius: 2 }}>
          <Typography sx={{ fontWeight: 850 }}>{match.team_a_name}: {match.team_a_score}</Typography>
          <Typography sx={{ fontWeight: 850 }}>{match.team_b_name}: {match.team_b_score}</Typography>
          <Typography variant="caption" color="text.secondary">Ball-by-ball scorecard was not recorded for this match.</Typography>
        </Box>
      )
    }
    return <Alert severity="info">The scoreboard appears here once scoring starts.</Alert>
  }

  const teamName = (id: number) => (id === match.team_a ? match.team_a_name : match.team_b_name)
  const keys = Object.keys(cr.innings).sort()
  const activeKey = tab && cr.innings[tab] ? tab : keys[keys.length - 1]
  const inn: InningsSummary = cr.innings[activeKey]
  const batters = inn.batter_stats ?? []
  const bowlers = inn.bowler_stats ?? []
  const notBatted = (inn.player_statuses ?? []).filter(p => p.status === 'Not Batted').map(p => p.name)
  const striker = inn.striker, nonStriker = inn.non_striker
  const ex = inn.extras
  const total = `${inn.runs}-${inn.wickets}`
  const isLive = match.status === 'live'
  const resultLine = cr.result_text || (isLive ? 'Match in progress' : match.status === 'completed' ? 'Match completed' : '')

  return (
    <Box>
      {resultLine && (
        <Typography sx={{ color: isLive ? '#dc2626' : '#2563eb', fontWeight: 800, mb: 1.5 }}>
          {isLive && '● LIVE · '}{resultLine}
        </Typography>
      )}
      {cr.toss_text && (
        <Typography variant="body2" sx={{ color: '#92400e', fontWeight: 700, mb: 1 }}>🪙 {cr.toss_text}</Typography>
      )}
      {isLive && cr.target != null && activeKey === '2' && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Target {cr.target} · need {inn.required_runs ?? 0}{inn.balls_remaining != null ? ` from ${inn.balls_remaining} balls` : ''}
        </Typography>
      )}

      <Stack direction="row" spacing={1} sx={{ mb: 1.5, flexWrap: 'wrap', rowGap: 1 }}>
        {keys.map((k, i) => {
          const i2 = cr.innings![k]
          const on = k === activeKey
          return (
            <Chip
              key={k} clickable onClick={() => setTab(k)}
              label={`${teamName(i2.batting_team)} (${i === 0 ? '1st' : '2nd'} Inn) · ${i2.runs}-${i2.wickets}`}
              sx={{ fontWeight: 800, bgcolor: on ? GREEN : '#e2e8f0', color: on ? 'white' : '#334155', '&:hover': { bgcolor: on ? GREEN : '#cbd5e1' } }}
            />
          )
        })}
      </Stack>

      <Stack direction="row" sx={{ bgcolor: GREEN, color: 'white', px: 1.5, py: 1, borderRadius: '8px 8px 0 0', justifyContent: 'space-between' }}>
        <Typography sx={{ fontWeight: 900 }}>{teamName(inn.batting_team)}</Typography>
        <Typography sx={{ fontWeight: 900 }}>{total} <Box component="span" sx={{ fontWeight: 500 }}>({inn.overs_display} Ov)</Box></Typography>
      </Stack>

      <TableContainer sx={{ border: '1px solid #e2e8f0', borderTop: 0 }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: '#f1f5f9' }}>
            <TableRow>
              <TableCell sx={th}>Batter</TableCell><TableCell sx={th} />
              <TableCell sx={th} align="right">R</TableCell><TableCell sx={th} align="right">B</TableCell>
              <TableCell sx={th} align="right">4s</TableCell><TableCell sx={th} align="right">6s</TableCell>
              <TableCell sx={th} align="right">SR</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {batters.map((b, i) => {
              const atCrease = !b.out && !isLive ? true : !b.out && (b.name === striker || b.name === nonStriker)
              return (
                <TableRow key={`${b.player_id ?? b.name}-${i}`}>
                  <TableCell sx={{ ...td, color: '#1d4ed8', fontWeight: 600 }}>
                    {b.name}{isLive && b.name === striker ? ' *' : ''}
                  </TableCell>
                  <TableCell sx={{ ...td, color: '#64748b', fontSize: 13 }}>
                    {b.out ? b.dismissal || 'out' : atCrease ? 'not out' : 'yet to bat'}
                  </TableCell>
                  <TableCell sx={{ ...td, fontWeight: 900 }} align="right">{b.runs}</TableCell>
                  <TableCell sx={td} align="right">{b.balls}</TableCell>
                  <TableCell sx={td} align="right">{b.fours}</TableCell>
                  <TableCell sx={td} align="right">{b.sixes}</TableCell>
                  <TableCell sx={td} align="right">{b.sr.toFixed(2)}</TableCell>
                </TableRow>
              )
            })}
            <TableRow>
              <TableCell sx={{ ...td, fontWeight: 700 }}>Extras</TableCell>
              <TableCell sx={{ ...td, color: '#64748b', fontSize: 13 }} colSpan={6}>
                {inn.total_extras} <Box component="span" sx={{ ml: 0.5 }}>(b {ex.b}, lb {ex.lb}, w {ex.wd}, nb {ex.nb})</Box>
              </TableCell>
            </TableRow>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ ...td, fontWeight: 900 }}>Total</TableCell>
              <TableCell sx={{ ...td, fontWeight: 900 }} colSpan={6}>
                {total} <Box component="span" sx={{ fontWeight: 500, color: '#64748b' }}>({inn.overs_display} Ov · RR {inn.run_rate.toFixed(2)})</Box>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      {notBatted.length > 0 && (
        <Typography variant="body2" sx={{ mt: 1.5 }}>
          <b>Did not bat:</b> <Box component="span" sx={{ color: '#1d4ed8' }}>{notBatted.join(', ')}</Box>
        </Typography>
      )}

      {(inn.fall_of_wickets?.length ?? 0) > 0 && (
        <Box sx={{ mt: 1.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 800, mb: 0.3 }}>Fall of wickets</Typography>
          <Typography variant="body2" color="text.secondary">
            {inn.fall_of_wickets!.map(f => `${f.wicket}-${f.score} (${f.batsman}, ${f.overs_display} ov)`).join(', ')}
          </Typography>
        </Box>
      )}

      <TableContainer sx={{ border: '1px solid #e2e8f0', mt: 2 }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: '#f1f5f9' }}>
            <TableRow>
              <TableCell sx={th}>Bowler</TableCell>
              <TableCell sx={th} align="right">O</TableCell><TableCell sx={th} align="right">M</TableCell>
              <TableCell sx={th} align="right">R</TableCell><TableCell sx={th} align="right">W</TableCell>
              <TableCell sx={th} align="right">Econ</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {bowlers.map((b, i) => (
              <TableRow key={`${b.player_id ?? b.name}-${i}`}>
                <TableCell sx={{ ...td, color: '#1d4ed8', fontWeight: 600 }}>{b.name}{isLive && b.name === inn.bowler ? ' *' : ''}</TableCell>
                <TableCell sx={td} align="right">{oversText(b.balls)}</TableCell>
                <TableCell sx={td} align="right">{b.maidens}</TableCell>
                <TableCell sx={td} align="right">{b.runs}</TableCell>
                <TableCell sx={{ ...td, fontWeight: 900 }} align="right">{b.wickets}</TableCell>
                <TableCell sx={td} align="right">{b.economy.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}
