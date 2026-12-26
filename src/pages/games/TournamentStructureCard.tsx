import React, { useEffect, useState } from 'react'
import { Box, Card, CardContent, Chip, Collapse, Typography } from '@mui/material'
import './cricketUx.css'
import { getTournamentStructure, type StructureSeries, type TournamentStructure } from '../../api/cricketLadder'

// District -> Revenue Divisions -> Taluks -> Villages, and the Village -> Taluk -> Revenue Division -> District
// qualification flow (cumulative points at every level) with the live state of each tournament, straight from Django.

const Row: React.FC<{ children: React.ReactNode; sx?: object }> = ({ children, sx }) =>
  <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, ...sx }}>{children}</Box>

const LEVEL_COLOR: Record<string, string> = { village: '#fef3c7', taluk: '#dcfce7', revenue_division: '#dbeafe', district: '#ede9fe' }

const Pill: React.FC<{ s: StructureSeries | null; label: string; onOpen: (id: number) => void }> = ({ s, label, onOpen }) => {
  if (!s) return <Chip size="small" variant="outlined" label={`${label}: not created`} />
  return (
    <Box sx={{ flex: 1, minWidth: 210 }}>
      <Chip size="small" clickable onClick={() => onOpen(s.id)} color={s.closed ? 'success' : s.status === 'running' ? 'info' : 'default'}
        label={`${label} · ${s.teams} teams · ${s.matches_played}/${s.matches_total} matches · ${s.closed ? (s.level === 'district' ? 'Champion crowned' : 'Closed') : s.status_display}`} />
      {s.qualified.length > 0 && (
        <Typography variant="caption" sx={{ display: 'block', mt: 0.25, color: '#15803d' }}>
          {s.level === 'district' ? '🏆 ' : '➜ '}{s.qualified.map(q => `${q.rank}. ${q.team_name}`).join(' · ')}
        </Typography>
      )}
    </Box>
  )
}

export const TournamentStructureCard: React.FC<{ eventId: number; onOpen: (seriesId: number) => void }> = ({ eventId, onOpen }) => {
  const [data, setData] = useState<TournamentStructure | null>(null)
  const [open, setOpen] = useState(true)
  useEffect(() => { getTournamentStructure(eventId).then(setData).catch(() => setData(null)) }, [eventId])
  if (!data || !data.district) return null
  return (
    <Card className="v2l-ux" sx={{ borderRadius: 3, border: '1px solid #dbe6f3', boxShadow: 'none', mb: 2 }}>
      <CardContent>
        <Row sx={{ justifyContent: 'space-between' }}>
          <Typography sx={{ fontWeight: 800 }}>{data.district.name} District - structure &amp; qualification flow</Typography>
          <Chip size="small" clickable onClick={() => setOpen(o => !o)} label={open ? 'Hide' : 'Show'} />
        </Row>
        <Typography variant="caption" color="text.secondary">
          {data.totals.revenue_divisions} revenue divisions · {data.totals.taluks} taluks · {data.totals.villages} villages. Teams play only in their own village's taluk and revenue division; the Top {data.top_n} of every level qualify.
        </Typography>
        <Collapse in={open}>
          <Box className="v2l-ux-flow" sx={{ mt: 1.5 }}>
            {data.flow.map((f, i) => (
              <Box key={f.level} className="v2l-ux-flow-card" sx={{ bgcolor: LEVEL_COLOR[f.level] }}>
                <Typography sx={{ fontWeight: 800, fontSize: 14 }}><span className="num">{i + 1}</span>{f.label}</Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>{f.rule}</Typography>
                <Typography className="up">{i < data.flow.length - 1 ? '⬆ ' : '🏆 '}{f.qualifies}</Typography>
              </Box>
            ))}
          </Box>
          {data.divisions.map(d => (
            <Box key={d.id} sx={{ mt: 2, border: '1px solid #bfdbfe', borderRadius: 2, p: 1.25, bgcolor: '#f8fbff' }}>
              <Typography sx={{ fontWeight: 800 }}>{d.name} Revenue Division <Typography component="span" variant="caption" color="text.secondary">({d.taluk_count} taluks · {d.villages} villages)</Typography></Typography>
              {d.taluks.map(t => (
                <Row key={t.id} sx={{ py: 0.75, borderTop: '1px solid #e2e8f0', alignItems: 'flex-start' }}>
                  <Box sx={{ width: { xs: '100%', sm: 150 } }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{t.name} Taluk</Typography>
                    <Typography variant="caption" color="text.secondary">{t.villages} villages</Typography>
                  </Box>
                  <Pill s={t.village_level} label="Village Level" onOpen={onOpen} />
                  <Pill s={t.taluk_level} label="Taluk Level" onOpen={onOpen} />
                </Row>
              ))}
              <Row sx={{ pt: 0.75, borderTop: '1px solid #bfdbfe', alignItems: 'flex-start' }}>
                <Box sx={{ width: { xs: '100%', sm: 150 } }}><Typography sx={{ fontWeight: 700, fontSize: 14 }}>Division final</Typography></Box>
                <Pill s={d.level} label="Revenue Division Level" onOpen={onOpen} />
              </Row>
            </Box>
          ))}
          <Box sx={{ mt: 2, border: '1px solid #ddd6fe', borderRadius: 2, p: 1.25, bgcolor: '#faf8ff' }}>
            <Row sx={{ alignItems: 'flex-start' }}>
              <Box sx={{ width: { xs: '100%', sm: 150 } }}><Typography sx={{ fontWeight: 800, fontSize: 14 }}>{data.district.name} District</Typography></Box>
              <Pill s={data.district_level} label="District Level" onOpen={onOpen} />
            </Row>
            {data.champion && <Typography sx={{ mt: 0.5, fontWeight: 800, color: '#a16207' }}>🏆 District Champion: {data.champion.team_name}</Typography>}
          </Box>
        </Collapse>
      </CardContent>
    </Card>
  )
}
