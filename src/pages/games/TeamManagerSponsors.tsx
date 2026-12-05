import { Box, Chip, Stack, Typography } from '@mui/material'
import type { TeamItem } from '../../api/games'

// Team Manager + Sponsors display.
//  - Manager: the separate manager when one was added, otherwise the Team Leader (shown as "Team Leader").
//  - Sponsors: rendered ONLY when the team has at least one; nothing at all otherwise.
export function managerLabel(team: Pick<TeamItem, 'manager' | 'team_leader_name'>): string {
  const m = team.manager
  if (!m || m.is_team_leader) return `${team.team_leader_name} (Team Leader)`
  return m.name
}

export function TeamManagerSponsors({ team, onDark = false, showSponsors = true }: { team: TeamItem; onDark?: boolean; showSponsors?: boolean }) {
  const sponsors = team.sponsors ?? []
  const m = team.manager
  const muted = onDark ? 'rgba(255,255,255,0.85)' : 'text.secondary'
  const contact = m && !m.is_team_leader ? [m.mobile, m.email].filter(Boolean).join(' · ') : ''
  return (
    <Box>
      <Typography variant="body2" sx={{ color: muted }}>
        <b>Team Manager:</b> {managerLabel(team)}{contact ? ` · ${contact}` : ''}
      </Typography>
      {showSponsors && sponsors.length > 0 && (
        <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.75, alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: muted }}><b>Sponsors:</b></Typography>
          {sponsors.map((s, i) => (
            <Chip
              key={s.id ?? i} size="small" label={s.name}
              title={[s.contact_person, s.contact_number, s.email].filter(Boolean).join(' · ') || undefined}
              sx={onDark ? { bgcolor: 'rgba(255,255,255,0.22)', color: 'white', fontWeight: 700 } : { fontWeight: 600 }}
            />
          ))}
        </Stack>
      )}
    </Box>
  )
}
