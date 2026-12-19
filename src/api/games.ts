import api from './axios'

// Django REST Framework returns { count, next, previous, results: [...] } for
// paginated list endpoints. Every list-returning call below is unwrapped with
// this helper (same convention as api/work.ts and api/chat.ts in this
// project) so pages never crash trying to .map() over a paginated object.
const unwrap = <T>(data: any): T[] => (Array.isArray(data) ? data : (data?.results ?? []))

// Some Django views wrap a single created/fetched object in an envelope, e.g.
// { message: "Team created", team: {...} } or { data: {...} }, instead of
// returning the object directly. This unwraps the first object-shaped value
// it finds under common envelope keys, falling back to the raw payload.
const unwrapObject = <T extends { id?: number }>(data: any, key?: string): T => {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    if (typeof data.id !== 'undefined') return data as T
    const candidates = [key, 'data', 'result', 'team', 'event', 'challenge_request', 'challenge'].filter(Boolean) as string[]
    for (const k of candidates) {
      if (data[k] && typeof data[k] === 'object' && typeof data[k].id !== 'undefined') return data[k] as T
    }
  }
  return data as T
}

export interface EventItem {
  id: number
  /** Number of registered teams (counted by the server - no need to download every team). */
  teams_count?: number
  name: string
  event_type: string
  event_date: string
  event_time: string
  venue: string
  description: string
  registration_start_date: string
  registration_end_date: string
  max_teams: number
  banner?: string | null
  banner_url?: string | null
  status: string
  created_by: number
  created_by_name: string
  created_at: string
  updated_at: string
  max_members: number
}

export interface TeamRegistrationProgress {
  players_added: number
  players_required: number
  substitutes_added: number
  substitutes_required: number
  members_added: number
  members_required: number
  squad_complete: boolean
  can_submit: boolean
}

export interface TeamSponsor {
  id?: number
  name: string
  contact_person?: string
  contact_number?: string
  email?: string
  notes?: string
}

// The Team Manager is the separate manager when one was added; otherwise the Team Leader
// (is_team_leader = true).
export interface TeamManager {
  name: string
  mobile: string
  email: string
  is_team_leader: boolean
}

export interface TeamItem {
  id: number
  event: number
  event_name: string
  name: string
  logo?: string | null
  logo_url?: string | null
  description: string
  team_leader: number
  team_leader_name: string
  contact_number: string
  email: string
  // Optional extras: manager falls back to the leader, sponsors may be empty.
  manager?: TeamManager
  has_separate_manager?: boolean
  manager_name?: string
  manager_mobile?: string
  manager_email?: string
  sponsors?: TeamSponsor[]
  // Registration lifecycle: 'incomplete' until 11 Players + 4 Substitutes are added AND the leader submits.
  registration_status?: 'incomplete' | 'registered'
  is_registered?: boolean
  registration_label?: string
  registration_progress?: TeamRegistrationProgress
  registered_at?: string | null
  status: string
  status_label: string
  // Team Challenge workflow status — see sportMeta.ts#challengeStatusMeta.
  challenge_status?: 'forming' | 'available' | 'challenge_sent' | 'challenge_received' | 'umpire_rejected' | 'accepted' | 'matched' | 'match_completed'
  challenge_status_label?: string
  // Whether this team may currently send/receive a challenge — requires
  // the full 17-member roster (11 Players + 4 Substitutes + 1 Umpire + 1
  // Score Card Mentor), all individually accepted. No testing shortcut.
  can_challenge?: boolean
  current_members: number
  pending_members: number
  max_members: number
  // Squad composition: 11 Players + 4 Substitutes + 1 Umpire + 1 Score
  // Card Mentor = 17 Members.
  current_players: number
  current_substitutes: number
  required_players: number
  required_substitutes: number
  current_umpires: number
  current_mentors: number
  required_umpires: number
  required_mentors: number
  members?: TeamMemberItem[]
  wins: number
  losses: number
  matches_played: number
  position_breakdown: Record<string, number>
  rank?: number | null
  // Cricket ladder position (see api/cricketLadder.ts for the full picture)
  ladder?: { series: number; level: string; level_display: string; points: number } | null
}

export interface TeamMemberItem {
  id: number
  team: number
  team_name: string
  user: number
  user_name: string
  user_email: string
  profile_photo_url?: string | null
  // Existing account profile image retained for other existing screens.
  // Cricket Live Score uses profile_photo_url from the registered TeamMember.
  user_profile_photo_url?: string | null
  player_number?: string
  member_type?: 'player' | 'substitute' | 'umpire' | 'mentor'
  member_type_display?: string
  position?: string
  status: 'pending' | 'accepted'
  status_display: string
  responded_at?: string | null
  joined_at: string
  // Extra context included so "My Invites" listings can render/link
  // without a second round-trip.
  event: number
  event_name: string
  team_leader_name: string
}

export interface ChallengeRequestItem {
  id: number
  challenger_team: number
  challenger_team_name: string
  opponent_team: number
  opponent_team_name: string
  opponent_leader: number
  opponent_leader_name: string
  event: number
  event_name: string
  // Which specific Tournament fixture (e.g. Demo1/Demo2) this challenge is
  // for, if the challenger picked one — optional, client-writable at
  // creation time only.
  tournament?: number | null
  tournament_name?: string | null
  team_leader: number
  team_leader_name: string
  // Both auto-derived server-side from the challenger team's roster —
  // never supplied by the client (Umpire/Score Card Mentor are fixed
  // 1-per-team roles, not chosen per-challenge).
  challenger_umpire?: number | null
  challenger_umpire_name?: string
  challenger_mentor?: number | null
  challenger_mentor_name?: string
  request_time: string
  opponent_status: string
  opponent_responded_at?: string | null
  rejection_reason?: string
  status: string
  message?: string
  admin_note: string
  // Cricket ladder challenges (null/absent for the older fixture challenges).
  ladder_series?: number | null
  ladder_level_display?: string
  closed_reason?: string
  challenger_rank?: number | null
  opponent_rank?: number | null
  ticket_required?: boolean
  ticket_consumed?: boolean
  expires_at?: string | null
  venue?: string
}

export interface AvailableUser {
  id: number
  full_name: string
  email: string
  mobile: string
  area_name?: string
  profile_photo?: string | null
}

// Team Challenge dev/test mode — see DEVELOPMENT_MODE in the backend's
// core/settings.py. Purely informational (shows the "Development Mode"
// badge); the backend enforces the real gating regardless of what the
// frontend thinks this value is.
export const getEventsConfig = () =>
  api.get('/events/config/').then(r => r.data as { development_mode: boolean })

export const getEvents = () => api.get('/events/events/').then(r => unwrap<EventItem>(r.data))
export const getEvent = (id: number) => api.get(`/events/events/${id}/`).then(r => unwrapObject<EventItem>(r.data, 'event'))
export const createEvent = (data: FormData | Record<string, unknown>) =>
  api.post('/events/events/', data, data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined).then(r => unwrapObject<EventItem>(r.data, 'event'))
export const updateEvent = (id: number, data: Record<string, unknown>) => api.patch(`/events/events/${id}/`, data).then(r => unwrapObject<EventItem>(r.data, 'event'))
export const deleteEvent = (id: number) => api.delete(`/events/events/${id}/`).then(r => r.data)
export const closeEventRegistration = (id: number) => api.post(`/events/events/${id}/close_registration/`).then(r => unwrapObject<EventItem>(r.data, 'event'))

// `series` (a tournament id) makes each team's challenge_status describe only
// that tournament — a team matched in another tournament still shows Available.
export const getTeams = (eventId?: number, series?: number | null, mine?: boolean) =>
  api.get('/events/teams/', { params: { ...(eventId ? { event: eventId } : {}), ...(series ? { series } : {}), ...(mine ? { mine: 1 } : {}) } }).then(r => unwrap<TeamItem>(r.data))
export const getTeam = (teamId: number) => api.get(`/events/teams/${teamId}/`).then(r => unwrapObject<TeamItem>(r.data, 'team'))
export const createTeam = (data: FormData) => api.post('/events/teams/', data, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => unwrapObject<TeamItem>(r.data, 'team'))
// Edit Team (leader only) — name, description, contact, email, logo. Squad
// membership itself goes through addMembers/removeMember/setMemberPosition
// below, not this call.
// Leader submits the registration. Succeeds only when all 15 members (11 Players + 4 Substitutes) are added.
export const completeTeamRegistration = (teamId: number) =>
  api.post(`/events/teams/${teamId}/complete-registration/`).then(r => unwrapObject<TeamItem>(r.data, 'team'))
export const updateTeam = (teamId: number, data: FormData) =>
  api.patch(`/events/teams/${teamId}/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => unwrapObject<TeamItem>(r.data, 'team'))
export const deleteTeam = (teamId: number) => api.delete(`/events/teams/${teamId}/`).then(r => r.data)

export const getTeamMembers = (teamId: number) => api.get(`/events/teams/${teamId}/members/`).then(r => unwrap<TeamMemberItem>(r.data))
export interface NewMemberEntry {
  user: number
  member_type: 'player' | 'substitute' | 'umpire' | 'mentor'
  position: string
  player_number?: string
  player_photo?: File | null
}
// Add Member and Edit Member both use the same multipart transport for
// player-photo persistence. The shared Axios client defaults to JSON, so
// sending FormData without this override can leave the local preview working
// while the actual file never reaches Django request.FILES.
const postTeamMemberMultipart = <T extends { id?: number }>(url: string, fd: FormData, key?: string) =>
  api.post(url, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then(r => unwrapObject<T>(r.data, key))

const appendTeamMemberPhoto = (fd: FormData, field: string, photo?: File | null) => {
  if (photo) fd.append(field, photo, photo.name)
}

export const addMembers = (teamId: number, members: NewMemberEntry[]) => {
  const fd = new FormData()
  fd.append('members', JSON.stringify(members.map(({ player_photo, ...m }) => m)))
  members.forEach(m => appendTeamMemberPhoto(fd, `player_photo_${m.user}`, m.player_photo))
  return postTeamMemberMultipart<TeamItem>(`/events/teams/${teamId}/add_members/`, fd, 'team')
}
export const removeMember = (teamId: number, memberId: number) => api.post(`/events/teams/${teamId}/remove_member/`, { member: memberId }).then(r => r.data)
export const setMemberPosition = (teamId: number, memberId: number, position: string) =>
  api.post(`/events/teams/${teamId}/members/${memberId}/set_position/`, { position }).then(r => unwrapObject<TeamMemberItem>(r.data))

export interface TeamMemberDisplayUpdate {
  position: string
  player_number?: string
  player_photo?: File | null
  remove_photo?: boolean
}
export const updateTeamMemberDisplay = (teamId: number, memberId: number, data: TeamMemberDisplayUpdate) => {
  const fd = new FormData()
  fd.append('position', data.position)
  fd.append('player_number', data.player_number ?? '')
  appendTeamMemberPhoto(fd, 'player_photo', data.player_photo)
  if (data.remove_photo) fd.append('remove_photo', 'true')
  return postTeamMemberMultipart<TeamMemberItem>(`/events/teams/${teamId}/members/${memberId}/set_position/`, fd)
}

// ── Member invite approval (a leader adding someone sends a PENDING invite;
// the invitee must accept it before they count toward the squad) ─────────
export const getMyTeamInvites = () => api.get('/events/my-team-invites/').then(r => unwrap<TeamMemberItem>(r.data))
export const acceptTeamInvite = (teamId: number, memberId: number) =>
  api.post(`/events/teams/${teamId}/members/${memberId}/accept_invite/`).then(r => unwrapObject<TeamMemberItem>(r.data))
export const declineTeamInvite = (teamId: number, memberId: number) =>
  api.post(`/events/teams/${teamId}/members/${memberId}/decline_invite/`).then(r => r.data)

export const getAvailableUsers = (eventId: number) => api.get(`/events/events/${eventId}/available_users/`).then(r => unwrap<AvailableUser>(r.data))
export const getEventLeaderboard = (eventId: number) => api.get(`/events/events/${eventId}/leaderboard/`).then(r => unwrap<TeamItem>(r.data))

export const createChallenge = (data: any) => api.post('/events/challenge-requests/', data).then(r => unwrapObject<ChallengeRequestItem>(r.data, 'challenge_request'))
export const getChallenges = () => api.get('/events/challenge-requests/').then(r => unwrap<ChallengeRequestItem>(r.data))
export const getChallenge = (id: number) => api.get(`/events/challenge-requests/${id}/`).then(r => unwrapObject<ChallengeRequestItem>(r.data, 'challenge_request'))
export const acceptChallenge = (id: number) => api.post(`/events/challenge-requests/${id}/accept/`).then(r => unwrapObject<ChallengeRequestItem>(r.data))
export const declineChallenge = (id: number, reason: string) => api.post(`/events/challenge-requests/${id}/decline/`, { reason }).then(r => unwrapObject<ChallengeRequestItem>(r.data))
export const approveChallenge = (id: number, admin_note?: string) => api.post(`/events/challenge-requests/${id}/approve/`, { admin_note }).then(r => r.data)
export const rejectChallenge = (id: number, admin_note?: string) => api.post(`/events/challenge-requests/${id}/reject/`, { admin_note }).then(r => r.data)
// After the opponent rejects the nominated umpire, the challenger's leader
// must replace their team's Umpire roster member (remove the old one, add
// + get acceptance on a new one via addMembers/removeMember above) and
// then resend — no umpire is passed here, it's re-derived server-side from
// the team's now-current accepted Umpire.
export const resendChallenge = (id: number) => api.post(`/events/challenge-requests/${id}/resend/`, {}).then(r => unwrapObject<ChallengeRequestItem>(r.data))

// ── Matches (auto-created on challenge approval) ────────────────────────

export interface MatchItem {
  id: number
  event: number
  event_name: string
  challenge: number | null
  stage: TournamentStage
  stage_display: string
  // Which specific Tournament fixture (e.g. Demo1/Demo2) this match
  // belongs to, if the challenge that created it named one.
  tournament?: number | null
  tournament_name?: string | null
  series?: number | null
  // Cricket ladder matches only
  ladder_level?: string
  ladder_level_display?: string
  ladder_upset?: boolean
  // Overs / level the Admin assigned on the tournament (null = scorer picks).
  config_overs?: number | null
  config_level?: string | null
  team_a: number
  team_a_name: string
  team_b: number
  team_b_name: string
  date: string
  time: string
  venue: string
  status: 'scheduled' | 'live' | 'completed' | 'cancelled'
  team_a_score?: number | null
  team_b_score?: number | null
  created_at: string
  // Whether the signed-in user (event admin, or either team's Umpire /
  // Score Card Mentor) may go-live / update the score / complete this
  // match — see MatchSerializer.get_can_manage on the backend.
  can_manage?: boolean
  cricket?: CricketSummary
}

// ── Ball-by-ball cricket scorecard — see backend events/cricket.py ─────

export type BallEvent = '0' | '1' | '2' | '3' | '4' | '6' | 'wd' | 'nb' | 'b' | 'lb' | 'w'

export interface BallHistoryEntry {
  index?: number
  event: BallEvent
  label: string
  runs: number
  legal: boolean
  extra_type: string | null
  wicket: boolean
  batsman_id?: number | null
  batsman: string
  bowler_id?: number | null
  bowler: string
  out_batsman_id?: number | null
  out_batsman: string | null
  wicket_type?: string | null
  new_batsman_id?: number | null
  new_batsman?: string | null
  // Standard cricket over.ball notation ("6.3") — computed fresh by the
  // backend on every read, so it's always in sync with edits/undos.
  over_ball: string
}

// Wicket dialog options — must match backend events/cricket.py#WICKET_TYPES.
export const WICKET_TYPES = ['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket', 'Other'] as const

export interface BatsmanStat { player_id?: number | null; name?: string; runs: number; balls: number; fours: number; sixes: number; out: boolean; sr: number; dismissal?: string }
export interface FallOfWicket { wicket: number; batsman: string; score: number; batsman_runs: number; overs_display: string }
export interface BowlerStat { player_id?: number | null; name?: string; balls: number; runs: number; wickets: number; maidens: number; economy: number }
export interface LastWicket {
  player_id?: number | null
  batsman: string
  batsman_runs: number
  batsman_balls: number
  bowler_id?: number | null
  bowler: string
  team_score: number
  team_wickets: number
  overs_display: string
}

export interface InningsSummary {
  batting_team: number
  bowling_team: number
  opening_striker_id?: number | null
  opening_striker?: string | null
  opening_non_striker_id?: number | null
  opening_non_striker?: string | null
  opening_bowler_id?: number | null
  opening_bowler?: string | null
  striker_id?: number | null
  striker: string
  non_striker_id?: number | null
  non_striker: string
  bowler_id?: number | null
  bowler: string
  completed: boolean
  previous_bowler_id?: number | null
  previous_bowler?: string | null
  awaiting_bowler?: boolean
  player_statuses?: { player_id?: number; user: number; name: string; member_type: 'player' | 'substitute'; status: 'Not Batted' | 'Batting' | 'Out' | 'Substitute' }[]
  history: BallHistoryEntry[]
  runs: number
  wickets: number
  legal_balls: number
  overs_display: string
  run_rate: number
  extras: { wd: number; nb: number; b: number; lb: number }
  total_extras: number
  batsmen: Record<string, BatsmanStat>
  bowlers: Record<string, BowlerStat>
  batter_stats?: BatsmanStat[]
  bowler_stats?: BowlerStat[]
  all_out: boolean
  fall_of_wickets?: FallOfWicket[]
  score_string: string
  required_runs?: number
  required_run_rate?: number | null
  balls_remaining?: number | null
  last_wicket: LastWicket | null
  partnership: { runs: number; balls: number }
}

export type TossDecision = 'bat' | 'bowl'
export interface TossInfo { winner_team: number; decision: TossDecision; batting_first_team: number }

export interface CricketSummary {
  active: boolean
  // Recorded when scoring starts; null on older matches that predate the toss step.
  toss?: TossInfo | null
  toss_text?: string | null
  current_innings?: 1 | 2
  target?: number | null
  winner_team?: number | null
  result_text?: string | null
  max_overs?: number | null
  tournament_level?: string | null
  innings?: Record<string, InningsSummary>
}

export const getMatches = (eventId: number, stage?: TournamentStage, tournament?: number, series?: number,
  extra?: { team?: number; limit?: number; offset?: number; status?: string }) =>
  api.get('/events/matches/', { params: { event: eventId, stage, tournament, series, ...extra } }).then(r => unwrap<MatchItem>(r.data))
export const getMatch = (id: number) =>
  api.get(`/events/matches/${id}/`).then(r => unwrapObject<MatchItem>(r.data))

// ── Live Score flow — Scheduled -> Live -> Completed ────────────────────
export const goLiveMatch = (id: number) =>
  api.post(`/events/matches/${id}/go_live/`).then(r => unwrapObject<MatchItem>(r.data))
export const updateMatchScore = (id: number, data: { team_a_score?: number | null; team_b_score?: number | null }) =>
  api.post(`/events/matches/${id}/update_score/`, data).then(r => unwrapObject<MatchItem>(r.data))
export const completeMatch = (id: number, data?: { team_a_score?: number | null; team_b_score?: number | null }) =>
  api.post(`/events/matches/${id}/complete/`, data ?? {}).then(r => unwrapObject<MatchItem>(r.data))

// ── Ball-by-ball cricket scoring ────────────────────────────────────────
export const initCricketScoring = (id: number, data: { toss_winner: number; toss_decision: TossDecision; striker_id: number; striker?: string; non_striker_id: number; non_striker?: string; bowler_id: number; bowler?: string; max_overs: number; tournament_level: string }) =>
  api.post(`/events/matches/${id}/cricket/init/`, data).then(r => unwrapObject<MatchItem>(r.data))
export const scoreBall = (id: number, data: { event: BallEvent; striker_id?: number; striker?: string; bowler_id?: number; bowler?: string; out_batsman_id?: number; out_batsman?: string; wicket_type?: string; new_batsman_id?: number; new_batsman?: string }) =>
  api.post(`/events/matches/${id}/cricket/ball/`, data).then(r => unwrapObject<MatchItem>(r.data))
// Corrects a specific already-recorded ball (by its position in the
// current innings' history, 0-based) — not just the last one.
export const editBall = (id: number, data: { index: number; event: BallEvent; out_batsman_id?: number; out_batsman?: string; wicket_type?: string; new_batsman_id?: number; new_batsman?: string }) =>
  api.post(`/events/matches/${id}/cricket/edit_ball/`, data).then(r => unwrapObject<MatchItem>(r.data))
export const undoBall = (id: number) =>
  api.post(`/events/matches/${id}/cricket/undo/`).then(r => unwrapObject<MatchItem>(r.data))
// Manually ends the current innings (e.g. overs done) WITHOUT starting the
// next one — the 2nd innings is only ever started by startNextInnings,
// called separately once the scorer has picked the new lineup.
export const endInnings = (id: number) =>
  api.post(`/events/matches/${id}/cricket/end_innings/`).then(r => unwrapObject<MatchItem>(r.data))
export const startNextInnings = (id: number, data: { striker_id: number; striker?: string; non_striker_id: number; non_striker?: string; bowler_id: number; bowler?: string }) =>
  api.post(`/events/matches/${id}/cricket/next_innings/`, data).then(r => unwrapObject<MatchItem>(r.data))

// ── Tournaments (the real venue/date/time/registration details admins
// enter separately from the lightweight Event) ──────────────────────────

export type TournamentStage = 'initial_match' | 'semi_final' | 'final'

// A named grouping (e.g. "IPL") the admin creates first — click it to see
// the actual dated fixtures (Demo1, Demo2...) inside it.
export interface TournamentSeriesItem {
  id: number
  event: number
  event_name: string
  stage: TournamentStage
  stage_display: string
  name: string
  description: string
  banner_url?: string | null
  overs?: number | null
  tournament_level?: string
  finalized_at?: string | null
  // Number of match slots in this tournament.
  fixture_count: number
  // Slots still waiting for one or both teams.
  open_slots?: number
  completed_matches?: number
  // Distinct teams taking part (joined or challenged into a slot).
  teams_count?: number
  created_at: string
}

export const getTournamentSeries = (eventId: number, stage?: TournamentStage, filters?: Record<string, string | number | undefined>) =>
  api.get('/events/tournament-series/', { params: { event: eventId, stage, ...(filters ?? {}) } }).then(r => unwrap<TournamentSeriesItem>(r.data))


export interface TournamentItem {
  id: number
  event: number
  event_name: string
  series?: number | null
  series_name?: string | null
  stage: TournamentStage
  stage_display: string
  name: string
  date: string
  time: string
  venue: string
  registration_open_date: string
  registration_close_date: string
  max_teams: number
  banner_url?: string | null
  description: string
  created_at: string
  // Initial Match only — the two teams that have registered directly for
  // this tournament (see registerTeamToTournament below). Empty/null until
  // a team registers; the tournament becomes "Team A vs Team B" once both
  // are filled and its Match is ready for Cricket Live Score.
  team_a?: number | null
  team_a_name?: string | null
  team_b?: number | null
  team_b_name?: string | null
  registered_teams_count?: number
  is_full?: boolean
  // Where this match slot stands: open (no team) · waiting (one team) ·
  // challenge_pending · scheduled / live / completed (its Match exists).
  slot_status?: 'open' | 'waiting' | 'challenge_pending' | 'scheduled' | 'live' | 'completed'
  match_id?: number | null
}

export const getTournaments = (eventId: number, stage?: TournamentStage, series?: number) =>
  api.get('/events/tournaments/', { params: { event: eventId, stage, series } }).then(r => unwrap<TournamentItem>(r.data))

// Initial Match only: a team leader registers their own team directly for
// a tournament (e.g. "T22") — no challenge, no admin approval. First team
// in becomes Team A, second becomes Team B; the match is auto-created the
// moment the second team registers.
export const registerTeamToTournament = (tournamentId: number, teamId: number) =>
  api.post<{ tournament: TournamentItem; match: MatchItem | null }>(
    `/events/tournaments/${tournamentId}/register_team/`, { team: teamId },
  ).then(r => r.data)

// Take a team back out of a match slot — allowed until the match is locked
// (both teams approved). A pending challenge on the slot is cancelled.
export const leaveTournament = (tournamentId: number, teamId: number) =>
  api.post(`/events/tournaments/${tournamentId}/leave_team/`, { team: teamId }).then(r => r.data)

// The challenger withdraws a challenge — allowed until the admin approves it.
export const withdrawChallenge = (challengeId: number) =>
  api.post(`/events/challenge-requests/${challengeId}/withdraw/`).then(r => r.data)

// ── Points Table — Played/Won/Lost/Points/NRR for one stage of an event,
// IPL-style. Top 4 by (points, then NRR) are flagged qualified, but only
// for the Initial Match stage (that's what decides Semi Final entry). ────

export interface PointsTableRow {
  team: number
  team_name: string
  played: number
  won: number
  lost: number
  tied?: number
  nr?: number
  points: number
  nrr: number | null
  rank: number
  qualified: boolean
  provisional_qualifier?: boolean
  qualification_cutoff?: number
}

export const getPointsTable = (eventId: number, stage: TournamentStage, series?: number) =>
  api.get<{ stage: TournamentStage; results: PointsTableRow[] }>(`/events/events/${eventId}/points_table/`, { params: { stage, series } }).then(r => r.data)
