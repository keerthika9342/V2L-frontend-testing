// One place that turns a cricket-ladder challenge into the words and colour shown to the user,
// so the Challenge Team page and the Team Details page always agree.

export type StageColor = 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'

export interface LadderChallengeLike {
  status: string
  opponent_status?: string
  closed_reason?: string
  opponent_team_name: string
  challenger_team_name?: string
  rejection_reason?: string
}

/** `sent` = this team sent the challenge (false = it was received). */
export function ladderChallengeStage(c: LadderChallengeLike, sent: boolean): { label: string; color: StageColor } {
  if (c.status === 'approved') return { label: 'Accepted — match scheduled', color: 'success' }
  if (c.status === 'pending') {
    return sent
      ? { label: `Waiting for ${c.opponent_team_name} to accept or reject`, color: 'warning' }
      : { label: 'Waiting for your answer', color: 'warning' }
  }
  switch (c.closed_reason) {
    case 'declined': return { label: 'Rejected', color: 'error' }
    case 'expired': return { label: 'Expired — no reply', color: 'default' }
    case 'withdrawn': return { label: 'Withdrawn', color: 'default' }
    case 'cancelled': return { label: 'Cancelled by admin', color: 'default' }
    default: return { label: 'Closed', color: 'default' }
  }
}

export const isLadderChallenge = (c: { ladder_series?: number | null }) => !!c.ladder_series
