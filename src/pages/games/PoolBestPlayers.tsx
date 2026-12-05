import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import { getBestPlayers, type BestPlayer, type BestPlayers } from '../../api/cricketLadder'

// Small "Best Players" strip under one points table: best batsman, bowler and all-rounder of THAT table's
// completed matches (ball-by-ball scorecards, computed by Django on every load).

const CARDS: Array<{ key: 'best_batsman' | 'best_bowler' | 'best_all_rounder'; title: string; icon: string; stats: (p: BestPlayer) => string }> = [
  { key: 'best_batsman', title: 'Best Batsman', icon: '🏏', stats: p => `${p.runs} runs · SR ${p.strike_rate.toFixed(0)} · HS ${p.highest}${p.highest_not_out ? '*' : ''}` },
  { key: 'best_bowler', title: 'Best Bowler', icon: '🎯', stats: p => `${p.wickets} wkts · econ ${p.economy?.toFixed(1) ?? '-'} · best ${p.best_bowling ?? '-'}` },
  { key: 'best_all_rounder', title: 'Best All-Rounder', icon: '⚡', stats: p => `${p.runs} runs · ${p.wickets} wkts · ${p.matches} matches` },
]

export const PoolBestPlayers: React.FC<{ seriesId: number; pool: number }> = ({ seriesId, pool }) => {
  const navigate = useNavigate()
  const [data, setData] = useState<BestPlayers | null>(null)
  useEffect(() => {
    let live = true
    setData(null)
    getBestPlayers(seriesId, 'all', 1, pool).then(d => { if (live) setData(d) }).catch(() => { if (live) setData(null) })
    return () => { live = false }
  }, [seriesId, pool])

  if (!data || data.matches_counted === 0) return null
  return (
    <Box sx={{ mt: 1.25 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>BEST PLAYERS · {data.matches_counted} completed matches</Typography>
      <Box sx={{ display: 'grid', gap: 1, mt: 0.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
        {CARDS.map(c => {
          const p = data.categories[c.key].players[0]
          return (
            <Box key={c.key} sx={{ p: 1.25, border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: '#f8fafc' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>{c.icon} {c.title.toUpperCase()}</Typography>
              {p ? (<>
                <Typography sx={{ fontWeight: 800, fontSize: 14, lineHeight: 1.3 }}>{p.name}</Typography>
                <Typography variant="caption" role="link" color="primary" onClick={() => p.team_id && navigate(`/app/games/teams/${p.team_id}/history`)}
                  sx={{ textDecoration: 'underline', cursor: 'pointer' }}>{p.team_name}</Typography>
                <Typography variant="body2" sx={{ color: '#4338ca', fontWeight: 700, fontSize: 13 }}>{c.stats(p)}</Typography>
              </>) : <Typography variant="body2" color="text.secondary">Not enough matches yet</Typography>}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
