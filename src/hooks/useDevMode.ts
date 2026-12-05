import { useQuery } from '@tanstack/react-query'
import { getEventsConfig } from '../api/games'

/**
 * Whether the backend is running with Team Challenge Development/Test
 * Mode on (DEVELOPMENT_MODE=true in the backend's .env). When true, teams
 * only need 1 accepted player (instead of the real 15) to be eligible to
 * challenge/be challenged — see Team.can_challenge in events/models.py.
 *
 * This hook is purely for showing the "Development Mode" badge in the UI.
 * The actual eligibility gate always comes from the backend
 * (`team.can_challenge`), so there's nothing to keep in sync here —
 * worst case this badge is briefly stale/missing while the request is in
 * flight, never a source of a real bypass.
 */
export function useDevMode(): boolean {
  const { data } = useQuery({
    queryKey: ['events-config'],
    queryFn: getEventsConfig,
    staleTime: 5 * 60 * 1000,
  })
  return !!data?.development_mode
}
