import SportsCricketIcon from '@mui/icons-material/SportsCricket'
import SportsSoccerIcon from '@mui/icons-material/SportsSoccer'
import SportsVolleyballIcon from '@mui/icons-material/SportsVolleyball'
import SportsBasketballIcon from '@mui/icons-material/SportsBasketball'
import SportsTennisIcon from '@mui/icons-material/SportsTennis'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'

export interface SportMeta {
  icon: typeof SportsCricketIcon
  color: string
  teamSize: number
}

// Every team — regardless of sport — must register exactly 15 players.
// Kept as a per-sport map (rather than a single constant) only so the
// icon/color lookup stays in one place; every entry is intentionally 15.
export const SPORT_META: Record<string, SportMeta> = {
  Cricket:    { icon: SportsCricketIcon,    color: '#0ea5e9', teamSize: 15 },
  Football:   { icon: SportsSoccerIcon,     color: '#22c55e', teamSize: 15 },
  Volleyball: { icon: SportsVolleyballIcon, color: '#f59e0b', teamSize: 15 },
  Basketball: { icon: SportsBasketballIcon, color: '#ef4444', teamSize: 15 },
  Badminton:  { icon: SportsTennisIcon,     color: '#8b5cf6', teamSize: 15 },
  Tennis:     { icon: SportsTennisIcon,     color: '#6366f1', teamSize: 15 },
}

export const EVENT_TYPES = Object.keys(SPORT_META)

// Playing positions offered in the "Set Position" dialog, per sport.
export const SPORT_POSITIONS: Record<string, string[]> = {
  Cricket:    ['Batsman', 'Bowler', 'All-rounder', 'Wicket-keeper', 'Captain'],
  Football:   ['Goalkeeper', 'Defender', 'Midfielder', 'Forward', 'Captain'],
  Volleyball: ['Setter', 'Libero', 'Outside Hitter', 'Middle Blocker', 'Opposite Hitter', 'Captain'],
  Basketball: ['Point Guard', 'Shooting Guard', 'Small Forward', 'Power Forward', 'Center', 'Captain'],
  Badminton:  ['Singles Player', 'Doubles Player', 'Captain'],
  Tennis:     ['Singles Player', 'Doubles Player', 'Captain'],
}

export const sportPositions = (type: string): string[] => SPORT_POSITIONS[type] ?? ['Player', 'Captain']

export const sportMeta = (type: string): SportMeta => SPORT_META[type] ?? { icon: EmojiEventsIcon, color: '#0ea5e9', teamSize: 17 }

// Team Challenge squad composition: every team must have exactly 11
// Players + 4 Substitutes + 1 Umpire + 1 Score Card Mentor = 17 Members,
// regardless of sport. All 17 are individually invited and must each
// accept — nothing is ever auto-accepted.
export const REQUIRED_PLAYERS = 11
export const REQUIRED_SUBSTITUTES = 4
export const REQUIRED_UMPIRES = 1
export const REQUIRED_MENTORS = 1

// The only three playing roles allowed when adding a Player or Substitute,
// for every sport, per the Team Challenge spec. Required at add-time for
// those two slots — Umpire and Score Card Mentor have no playing role.
export const TEAM_ROLE_OPTIONS = ['Batsman', 'Bowler', 'All-Rounder'] as const

// The four squad slots a member can be added into.
export const MEMBER_TYPE_OPTIONS = [
  { value: 'player', label: 'Player' },
  { value: 'substitute', label: 'Substitute' },
  { value: 'umpire', label: 'Umpire' },
  { value: 'mentor', label: 'Score Card Mentor' },
] as const

export const statusColor = (status?: string): 'default' | 'success' | 'warning' | 'error' | 'info' | 'primary' => {
  const s = (status || '').toLowerCase()
  if (['approved', 'active', 'open', 'scheduled', 'confirmed'].includes(s)) return 'success'
  if (['pending', 'draft'].includes(s)) return 'warning'
  if (['rejected', 'cancelled', 'closed'].includes(s)) return 'error'
  if (['live'].includes(s)) return 'error'
  if (['completed', 'ongoing'].includes(s)) return 'info'
  return 'default'
}

// Team Challenge workflow status badge — mirrors the backend's
// `challenge_status` field on TeamSerializer (see events/serializers.py).
export interface ChallengeStatusMeta {
  label: string
  color: 'default' | 'success' | 'warning' | 'error' | 'info' | 'primary'
  bg: string
  fg: string
}

export const CHALLENGE_STATUS_META: Record<string, ChallengeStatusMeta> = {
  forming:             { label: 'Forming Squad',           color: 'default', bg: '#f1f5f9', fg: '#475569' },
  available:           { label: 'Available',                color: 'success', bg: '#dcfce7', fg: '#166534' },
  challenge_sent:      { label: 'Challenge Sent',            color: 'warning', bg: '#fef3c7', fg: '#92400e' },
  challenge_received:  { label: 'Challenge Received',        color: 'info',    bg: '#dbeafe', fg: '#1e40af' },
  accepted:            { label: 'Awaiting Admin Approval',   color: 'info',    bg: '#e0e7ff', fg: '#3730a3' },
  rejected:            { label: 'Rejected',                  color: 'error',   bg: '#fee2e2', fg: '#991b1b' },
  matched:             { label: 'Matched',                   color: 'primary', bg: '#ede9fe', fg: '#5b21b6' },
  match_completed:     { label: 'Match Completed',           color: 'default', bg: '#e2e8f0', fg: '#334155' },
}

export const challengeStatusMeta = (status?: string): ChallengeStatusMeta =>
  CHALLENGE_STATUS_META[status || 'available'] ?? CHALLENGE_STATUS_META.available
