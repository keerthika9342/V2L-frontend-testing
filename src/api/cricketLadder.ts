import api from './axios'

// Cricket points ladder (user side):
// Village -> Taluk -> Revenue Division -> District -> Zone -> Tamil Nadu State.

export type LadderLevel = 'village' | 'taluk' | 'revenue_division' | 'district' | 'zone' | 'state'

export const LADDER_LEVELS: Array<{ value: LadderLevel; label: string }> = [
  { value: 'village', label: 'Village' },
  { value: 'taluk', label: 'Taluk' },
  { value: 'revenue_division', label: 'Revenue Division' },
  { value: 'district', label: 'District' },
  { value: 'zone', label: 'Zone' },
  { value: 'state', label: 'Tamil Nadu' },
]

export interface LadderSeries {
  id: number
  event: number
  name: string
  description?: string
  overs?: number | null
  ladder_enabled: boolean
  top_rank_cutoff: number
  ticket_limit: number | null
  upset_multiplier: number
  rematch_cooldown_days: number
  challenge_expiry_hours: number
  finalized_at?: string | null
  prize_available?: boolean
  prize_title?: string
  prize_details?: string
  teams_count?: number
  hierarchy_level?: LadderLevel | ''
  hierarchy_level_display?: string
  place_name?: string | null
  qualification_count?: number
  qualification_only?: boolean
  is_championship_final?: boolean
  next_series_name?: string | null
}

export interface LadderRegistration {
  id: number; team: number; team_name: string; status: 'pending' | 'approved' | 'rejected'; status_display: string
  location?: TeamLocation
}
export const getMyRegistrations = (id: number) =>
  api.get<LadderRegistration[]>(`${base(id)}/registrations/`).then(r => r.data)

export interface TicketInfo { unlimited: boolean; limit: number | null; used: number; remaining: number | null }

export interface LadderRow {
  entry: number
  rank: number
  team: number
  team_name: string
  team_leader_name: string
  level: LadderLevel
  level_display: string
  points: number
  target: number
  points_to_target: number
  played: number
  won: number
  lost: number
  tied: number
  no_result: number
  nrr: number
  top_four: boolean
  state_qualified: boolean
  promoted?: boolean
  promoted_to_series?: number | null
  tickets: TicketInfo
  village: string
  taluk: string
  revenue_division: string
  district: string
  zone: string | null
  waiting_for_zone: boolean
  /** Only on the Tamil Nadu top-four rows: the team's accepted squad, captain first. */
  players?: Array<{ name: string; role: string; position: string; is_leader: boolean; number: string }>
}

export type TeamLocation = { team_name: string; tournament_level: string; district: string | null; revenue_division: string | null; taluk: string | null; village: string | null }

export interface MyEntry extends LadderRow {
  location?: TeamLocation
  pool_size: number
  location_id: number | null
  location_name: string | null
  next_level: LadderLevel | null
  next_level_display: string | null
  has_unplayed_match: boolean
}

export interface OpponentOption {
  rank: number
  team: number
  team_name: string
  team_leader_name: string
  points: number
  played: number
  won: number
  lost: number
  top_four: boolean
  can_challenge: boolean
  reason: string
  code: string
  ticket_required: boolean
  rematch_available_on: string | null
}

export interface LadderEntryResponse {
  joined: boolean
  entry: MyEntry | null
  opponents: OpponentOption[]
  tickets?: TicketInfo
  can_join?: boolean
  village_linked?: boolean
}

export interface LadderOverview {
  series: number
  name: string
  finalized: boolean
  levels: Array<{ level: LadderLevel; label: string; target_points: number; teams: number }>
  teams_total: number
  matches_total: number
  matches_completed: number
  matches_open: number
  challenges_pending: number
  rules: {
    top_four_size: number
    ticket_limit: number | null
    tickets_unlimited: boolean
    upset_multiplier: number
    rematch_cooldown_days: number
    challenge_expiry_hours: number
    points_for_win: number
    points_for_tie: number
    points_for_no_result: number
    points_for_loss: number
  }
}

export interface LadderStandings {
  series: number
  top_four_size: number
  levels: Array<{
    level: LadderLevel
    level_display: string
    target_points: number
    teams_count: number
    total_pools?: number
    pools: Array<{ series?: number; location_id: number | null; location_name: string; size: number; promoted_count?: number; teams: LadderRow[]; closed?: boolean; series_name?: string; is_final?: boolean; qualification_count?: number; next_series_name?: string | null; next_level_display?: string | null }>
  }>
}

export interface LadderTopFour {
  series: number
  top_four_size: number
  finalized: boolean
  finalized_at: string | null
  teams_at_state: number
  top_four: LadderRow[]
  others: LadderRow[]
}

export interface LadderChallenge {
  id: number
  challenger_team: number
  challenger_team_name: string
  opponent_team: number
  opponent_team_name: string
  opponent_leader: number
  ladder_level: LadderLevel | ''
  ladder_level_display?: string
  challenger_rank: number | null
  opponent_rank: number | null
  ticket_required: boolean
  ticket_consumed: boolean
  status: string
  opponent_status: string
  closed_reason: string
  rejection_reason?: string
  expires_at: string | null
  request_time: string
  message?: string
  venue?: string
  proposed_date?: string | null
  proposed_time?: string | null
  match_id?: number | null
}

const unwrap = <T>(data: any): T[] => (Array.isArray(data) ? data : (data?.results ?? []))
const base = (id: number) => `/events/tournament-series/${id}`

export const getLadderSeries = (eventId: number) =>
  api.get('/events/tournament-series/', { params: { event: eventId } })
    .then(r => unwrap<LadderSeries>(r.data).filter(s => s.ladder_enabled))

/** Which cricket tournaments a team is in (``joined``) or waiting to get into (``pending`` / ``rejected``). */
export interface TeamLadderTournament {
  series: number
  name: string
  state: 'joined' | 'pending' | 'rejected' | 'promoted'
  finalized: boolean
  level: LadderLevel | ''
  level_display: string
  place_name: string | null
}
export const getTeamLadderTournaments = (teamId: number) =>
  api.get<{ team: number; tournaments: TeamLadderTournament[] }>(`/events/teams/${teamId}/ladder-tournaments/`)
    .then(r => r.data.tournaments)

export const getLadderOverview = (id: number) => api.get<LadderOverview>(`${base(id)}/ladder/`).then(r => r.data)
export const getLadderEntry = (id: number, team: number) =>
  api.get<LadderEntryResponse>(`${base(id)}/ladder/entry/`, { params: { team } }).then(r => r.data)
export const joinLadder = (id: number, team: number) =>
  api.post<{ entry?: MyEntry; pending_approval?: boolean }>(`${base(id)}/join/`, { team }).then(r => r.data)
export const getLadderStandings = (id: number, level?: LadderLevel, location?: number | null, maxPools?: number) =>
  api.get<LadderStandings>(`${base(id)}/ladder/standings/`, {
    params: { level, location: location ?? undefined, max_pools: maxPools },
  }).then(r => r.data)
export const getLadderTopFour = (id: number) => api.get<LadderTopFour>(`${base(id)}/top-four/`).then(r => r.data)
export const getLadderChallenges = (id: number) =>
  api.get(`${base(id)}/ladder/challenges/`).then(r => unwrap<LadderChallenge>(r.data))

export const sendLadderChallenge = (data: {
  challenger_team: number; opponent_team: number; event: number; series?: number
  message?: string; venue?: string; proposed_date?: string; proposed_time?: string
}) => api.post<LadderChallenge>('/events/challenge-requests/', data).then(r => r.data)

export const answerLadderChallenge = (id: number, accept: boolean, reason = '') =>
  accept
    ? api.post(`/events/challenge-requests/${id}/accept/`).then(r => r.data)
    : api.post(`/events/challenge-requests/${id}/decline/`, { reason }).then(r => r.data)

export const withdrawLadderChallenge = (id: number) =>
  api.post(`/events/challenge-requests/${id}/withdraw/`).then(r => r.data)

/** Pull a readable message out of a DRF error. */
export const apiErrorText = (e: any, fallback: string): string => {
  const d = e?.response?.data
  if (!d) return fallback
  if (typeof d === 'string') return d
  if (d.detail) return String(d.detail)
  const first = Object.values(d)[0] as any
  if (Array.isArray(first)) return String(first[0])
  return first ? String(first) : fallback
}

// ── My area road-map: only the area the team has reached ────────────────────
export interface AreaPlayer { id: number; name: string; role: string; role_display: string; position: string; number: string; is_leader: boolean }
export interface AreaTeam {
  team: number; team_name: string; leader: string; level: LadderLevel; level_display: string
  points: number; played: number; won: number; rank: number | null; village: string; taluk: string
  players_count: number; players: AreaPlayer[]
}
export interface LadderArea {
  team: number; level: LadderLevel; level_display: string; area_name: string | null
  home: { village: string; taluk: string; revenue_division: string; district: string; zone: string | null }
  roadmap: Array<{ level: LadderLevel; label: string; name: string; target_points: number; status: 'done' | 'current' | 'locked'; teams: number | null }>
  teams_in_area: number; players_in_area: number
  detail_scope?: string; summary?: Array<{ name: string; teams: number; label: string }>
  villages: Array<{ taluk: string; village: string; teams: AreaTeam[] }>
}
export const getLadderArea = (id: number, team: number) =>
  api.get<LadderArea>(`${base(id)}/ladder/area/`, { params: { team } }).then(r => r.data)

// ── Best players + team history (computed from completed matches' ball-by-ball scorecards) ─────────────
export type PlayerLevelKey = 'all' | 'village' | 'taluk' | 'revenue_division' | 'district'

export interface BestPlayer {
  player_id: number
  name: string
  team_id: number | null
  team_name: string | null
  village: string | null
  taluk: string | null
  position: string | null
  rank: number
  score: number
  matches: number
  wins: number
  innings: number
  runs: number
  balls: number
  fours: number
  sixes: number
  not_outs: number
  fifties: number
  highest: number
  highest_not_out: boolean
  average: number | null
  strike_rate: number
  bowl_innings: number
  overs: string
  bowl_balls: number
  runs_conceded: number
  wickets: number
  maidens: number
  economy: number | null
  best_bowling: string | null
  bowling_average: number | null
  by_level: Record<string, { level_display: string; matches: number; runs: number; balls: number; wickets: number; overs: string; runs_conceded: number }>
}

export type BestPlayerCategoryKey = 'player_of_tournament' | 'best_batsman' | 'best_bowler' | 'best_all_rounder' | 'most_runs' | 'most_wickets'

export interface BestPlayers {
  series: number
  level: PlayerLevelKey
  levels: Array<{ key: PlayerLevelKey; label: string }>
  matches_counted: number
  players_counted: number
  matches_by_level: Record<string, number>
  order: BestPlayerCategoryKey[]
  categories: Record<BestPlayerCategoryKey, { key: BestPlayerCategoryKey; title: string; metric: string; how: string; players: BestPlayer[] }>
}

export const getBestPlayers = (id: number, level?: PlayerLevelKey, top = 10, pool?: number) =>
  api.get<BestPlayers>(`${base(id)}/best-players/`, { params: { level: level && level !== 'all' ? level : undefined, top, pool } }).then(r => r.data)

export const getPlayerCard = (id: number, playerId: number) =>
  api.get<BestPlayer>(`${base(id)}/best-players/${playerId}/`).then(r => r.data)

export interface TeamScoreMark { score: number; against: string; match: number; date: string; level: string }
export interface TeamRecord {
  played: number; won: number; lost: number; tied: number; win_percentage: number
  total_runs: number; runs_conceded: number; average_score: number; average_conceded: number
  highest_score: TeamScoreMark | null; lowest_score: TeamScoreMark | null
  level_display?: string
}
export interface TeamMatchRow {
  match: number; date: string; series: number | null; series_name: string | null; level: string | null
  level_display: string | null; opponent_id: number; opponent: string; own_score: number | null
  opponent_score: number | null; result: 'won' | 'lost' | 'tied'; result_text: string | null
}
export interface TeamJourneyLink {
  series: number; series_name: string; level: string; level_display: string | null; rank: number | null
  qualified_at: string | null
}
export interface TeamJourneyRow {
  level: string; level_display: string; order: number; reached: boolean; is_start: boolean; note: string | null
  status: 'champion' | 'qualified' | 'finished' | 'running' | 'not_reached'; status_display: string
  entry_type: 'direct' | 'qualified' | null; entry_display: string | null
  series?: number; series_name?: string; rank?: number | null; teams?: number; closed?: boolean
  in_qualifying_position?: boolean
  entered_from?: TeamJourneyLink | null
  qualified_to?: TeamJourneyLink | null
  registration?: { status: string; submitted_at: string } | null
  played?: number; won?: number; lost?: number; tied?: number; points?: number
  win_percentage?: number; total_runs?: number; average_score?: number; highest_score?: TeamScoreMark | null
  matches?: TeamMatchRow[]
}
export interface TeamSquadRow {
  player_id: number; name: string; position: string | null; number: string | null; is_captain: boolean
  matches: number; runs: number; highest: number; strike_rate: number; wickets: number; economy: number | null
}
export interface TeamBest {
  biggest_win: { margin: number; score: number; against_score: number; against: string; match: number; date: string
                 result_text: string | null } | null
  best_batting: { name: string; runs: number; balls: number; not_out: boolean; against: string; match: number; date: string } | null
  best_bowling: { name: string; wickets: number; runs: number; against: string; match: number; date: string } | null
}
export interface TeamHistory {
  team: { id: number; name: string; description: string; captain: string | null; village: string | null; taluk: string | null
          revenue_division: string | null; district: string | null; is_champion: boolean; event: number }
  path: { started_level: string | null; started_level_display: string | null; entered_directly: boolean
          entry_display: string | null; current_level: string | null; current_level_display: string | null
          current_status: string | null; levels_played: number; direct_entries: number; qualifications: number }
  summary: TeamRecord
  by_level: Record<string, TeamRecord>
  journey: TeamJourneyRow[]
  best: TeamBest
  other_matches: TeamMatchRow[]
  achievements: Array<{ icon: string; title: string; detail: string }>
  squad: TeamSquadRow[]
  top_scorer: TeamSquadRow | null
  top_wicket_taker: TeamSquadRow | null
  recent_matches: TeamMatchRow[]
}

export const getTeamHistory = (teamId: number) =>
  api.get<TeamHistory>(`/events/teams/${teamId}/history/`).then(r => r.data)

export interface StructureSeries {
  id: number; name: string; level: string; teams: number; matches_played: number; matches_total: number; closed: boolean
  status: 'not_started' | 'running' | 'closed'; status_display: string; qualification_count: number
  leader: { team: number; team_name: string; points: number } | null
  qualified: Array<{ team: number; team_name: string; rank: number }>
  next_series: number | null; next_series_name: string | null
}
export interface TournamentStructure {
  district: { id: number; name: string } | null
  flow: Array<{ level: string; label: string; held_over: string; rule: string; qualifies: string }>
  top_n: number
  totals: { revenue_divisions: number; taluks: number; villages: number }
  divisions: Array<{
    id: number; name: string; taluk_count: number; villages: number; level: StructureSeries | null
    taluks: Array<{ id: number; name: string; villages: number; village_level: StructureSeries | null; taluk_level: StructureSeries | null }>
  }>
  district_level: StructureSeries | null
  champion: { team: number; team_name: string; rank: number } | null
}

export const getTournamentStructure = (eventId?: number) =>
  api.get<TournamentStructure>('/events/tournament-structure/', { params: { event: eventId } }).then(r => r.data)
