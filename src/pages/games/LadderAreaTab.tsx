import React, { useEffect, useState } from 'react'
import { Alert, Box, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import { getLadderArea, type LadderArea } from '../../api/cricketLadder'

// "My area": the road-map from the team's village up to Tamil Nadu, and ONLY the teams and
// players inside the area the team has reached so far. Reach Taluk and the whole taluk opens up.

const COLORS = { done: '#16a34a', current: '#4f46e5', locked: '#94a3b8' } as const

export const LadderAreaTab: React.FC<{ seriesId: number; teamId: number; refreshKey?: unknown }> = ({ seriesId, teamId, refreshKey }) => {
  const [data, setData] = useState<LadderArea | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    setError('')
    getLadderArea(seriesId, teamId)
      .then(d => live && setData(d))
      .catch(e => live && setError(e?.response?.data?.detail || 'Could not load your area.'))
    return () => { live = false }
  }, [seriesId, teamId, refreshKey])

  if (error) return <Alert severity="info">{error}</Alert>
  if (!data) return <CircularProgress size={22} />

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography sx={{ fontWeight: 800 }}>Your road-map</Typography>
        <Typography variant="body2" color="text.secondary">
          You are in {data.home.village}, {data.home.taluk}. Win matches to open the next area.
        </Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          {data.roadmap.map((step, i) => (
            <Box key={step.level} sx={{
              border: `2px solid ${COLORS[step.status]}`, borderRadius: 2, px: 1.5, py: 0.75, minWidth: 130,
              bgcolor: step.status === 'current' ? '#eef2ff' : 'transparent', opacity: step.status === 'locked' ? 0.65 : 1,
            }}>
              <Typography variant="caption" sx={{ color: COLORS[step.status], fontWeight: 800, textTransform: 'uppercase' }}>
                {i + 1}. {step.label}{step.status === 'done' ? ' ✓' : step.status === 'locked' ? ' 🔒' : ' ← you are here'}
              </Typography>
              <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{step.name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {step.teams !== null ? `${step.teams} team${step.teams === 1 ? '' : 's'} · ` : ''}{step.target_points} pts to move up
              </Typography>
            </Box>
          ))}
        </Stack>
      </Box>

      <Box>
        <Typography sx={{ fontWeight: 800 }}>
          {data.level_display}: {data.area_name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {data.teams_in_area} team{data.teams_in_area === 1 ? '' : 's'} and {data.players_in_area} players in this area.
        </Typography>
      </Box>

      {data.summary && data.summary.length > 0 && (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            Teams by {data.summary[0].label.toLowerCase()} (full details below are for your own pool):
          </Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {data.summary.map(x => <Chip key={x.name} size="small" label={`${x.name} · ${x.teams}`} />)}
          </Stack>
        </Box>
      )}

      {data.villages.map(v => (
        <Box key={`${v.taluk}-${v.village}`} sx={{ border: '1px solid #e2e8f0', borderRadius: 3, p: 1.5 }}>
          <Typography sx={{ fontWeight: 700 }}>{v.village} <Typography component="span" variant="caption" color="text.secondary">· {v.taluk}</Typography></Typography>
          {v.teams.map(t => (
            <Box key={t.team} sx={{ mt: 1, p: 1, borderRadius: 2, bgcolor: t.team === teamId ? '#eef2ff' : '#f8fafc' }}>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{t.team_name}{t.team === teamId ? ' (you)' : ''}</Typography>
                <Chip size="small" label={t.level_display} />
                <Typography variant="caption" color="text.secondary">{t.points} pts · {t.won}/{t.played} won{t.rank ? ` · rank #${t.rank}` : ''}</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {t.players.length ? t.players.map(p => `${p.name}${p.is_leader ? ' (leader)' : ''}`).join(', ') : 'No accepted players yet'}
              </Typography>
            </Box>
          ))}
        </Box>
      ))}
    </Stack>
  )
}
