# Events -> Games rename + Tournament Stages — user-v2l changelog

Validated with `npx tsc -b --noEmit` (clean) and a full `npm run build`
(clean) against the actual backend contract in the paired `backend-v2l`
update.

## Renamed
- `src/api/events.ts` -> `src/api/games.ts` (same field/type renames as
  the admin app, plus tournament-stage and district additions).
- `src/api/eventsLocalFallback.ts` — deleted. It was dead code (grepped:
  zero imports anywhere in the app) — a localStorage stand-in the
  backend's real member-management endpoints made obsolete, per its own
  file header ("Remove this file once the backend endpoints exist").
- `src/pages/events/` -> `src/pages/games/`, every file renamed:
  `EventsPage`->`GamesPage`, `EventDetailPage`->`GameDetailPage`,
  `EventFlowStepper`->`GameFlowStepper`, `CreateEventPage`->`CreateGamePage`,
  `AdminEventsPage`->`AdminGamesPage` (`CreateTeamPage`, `TeamListPage`,
  `TeamDetailPage`, `ChallengeTeamPage`, `LiveScorePage`, `DevModeBadge`
  keep their names — already sport/domain-neutral).
- Routes moved from `/app/events/...` to `/app/games/...` in `App.tsx`;
  `/app/events/*` now redirects to `/app/games` for old links/bookmarks.
  Nav label + i18n keys (`nav.events`/`nav.event_admin` ->
  `nav.games`/`nav.game_admin`) updated in `UserLayout.tsx` /
  `en.json` / `ta.json`.
- Two stray imports outside `pages/games/` fixed: `hooks/useDevMode.ts`
  and `pages/notifications/NotificationsPage.tsx`.

## New: "ask the player's place" (TeamDetailPage.tsx)
The Add Members dialog now shows an optional **Place** dropdown per
selected candidate (backed by `geoApi.getDistricts()`), defaulting to
"use their own registered area." Only sent to the backend when the
leader picks something other than the default — matches
`TeamMember.district` on the backend, which is what area-wise (not
venue-wise) ranking is built on.

## Reworked: LiveScorePage.tsx (not just renamed)
The backend's ball-by-ball engine now derives striker/non-striker/bowler
automatically instead of taking them as free-text input on every ball
(see the backend changelog), so this page changed to match:
- Removed the old editable "Current Players" striker/bowler text fields
  during live play — striker/non-striker/bowler are now shown read-only,
  driven entirely by what the backend derives.
- Added the **over-end bowler prompt**: when an over completes, the
  scoring buttons are gated behind a "select the next bowler" field
  (mirrors the backend's `awaiting_new_over_bowler` / `last_over_bowler`),
  and the same bowler can't be re-selected.
- Wicket flow now sends `new_batsman` (who's walking in) instead of
  reusing the old `striker` field.
- Added a genuine **Cricbuzz-style scorecard**: a batting table (Batter,
  R, B, 4s, 6s, SR) and bowling table (O, R, W, Econ) per innings, plus
  the extras line and total — matching the layout of the reference
  scorecard (batter names, R/B/4s/6s/SR columns, extras breakdown).
  4s/6s are counted client-side from the ball history the backend
  already returns (the derived per-batsman stats only carry runs/balls).
