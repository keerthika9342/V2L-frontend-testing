/* Presentational pieces of the cricket Live Score board.
 *
 * Nothing here talks to the backend or owns scoring state: LiveScorePage.tsx keeps every handler
 * (hitBall, confirmWicket, undo, end innings ...) and passes them in as props. These components only
 * decide how the numbers are laid out and explained, in plain words, for people who don't know cricket. */
import type { ReactNode } from 'react'
import { Avatar, ButtonBase } from '@mui/material'
import SportsCricketIcon from '@mui/icons-material/SportsCricket'
import UndoIcon from '@mui/icons-material/Undo'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined'
import type {
  BallEvent, BallHistoryEntry, BatsmanStat, BowlerStat, InningsSummary, TeamMemberItem,
} from '../../api/games'
import './liveScoreBoard.css'

export const BALLS_PER_OVER = 6
export const MAX_WICKETS = 10          // same as backend events/cricket.py MAX_WICKETS

// ── small text helpers ──────────────────────────────────────────────────────
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const oversText = (balls: number) => `${Math.floor(balls / BALLS_PER_OVER)}.${balls % BALLS_PER_OVER}`

export const ballOutcomeText = (ball: BallHistoryEntry) => {
  if (ball.wicket) return 'WICKET'
  if (ball.event === '0') return 'Dot Ball'
  if (ball.event === 'wd') return `${ball.runs} Wide${ball.runs === 1 ? '' : 's'}`
  if (ball.event === 'nb') return `${ball.runs} No Ball${ball.runs === 1 ? '' : 's'}`
  if (ball.event === 'b') return `${ball.runs} Bye${ball.runs === 1 ? '' : 's'}`
  if (ball.event === 'lb') return `${ball.runs} Leg Bye${ball.runs === 1 ? '' : 's'}`
  return `${ball.runs} Run${ball.runs === 1 ? '' : 's'}`
}

export const groupBallsByOver = (history: BallHistoryEntry[]) => history.reduce<Record<string, BallHistoryEntry[]>>((groups, ball) => {
  const over = ball.over_ball.split('.')[0]
  ;(groups[over] ??= []).push(ball)
  return groups
}, {})

type ChipKind = 'dot' | 'run' | 'four' | 'six' | 'extra' | 'wicket'
const ballChip = (b: BallHistoryEntry): { text: string; kind: ChipKind; title: string } => {
  if (b.wicket) return { text: 'W', kind: 'wicket', title: 'Wicket' }
  switch (b.event) {
    case '0': return { text: '0', kind: 'dot', title: 'No runs' }
    case '4': return { text: '4', kind: 'four', title: 'Four runs' }
    case '6': return { text: '6', kind: 'six', title: 'Six runs' }
    case 'wd': return { text: 'Wd', kind: 'extra', title: 'Wide' }
    case 'nb': return { text: 'Nb', kind: 'extra', title: 'No ball' }
    case 'b': return { text: 'B', kind: 'extra', title: 'Bye' }
    case 'lb': return { text: 'Lb', kind: 'extra', title: 'Leg bye' }
    default: return { text: b.event, kind: 'run', title: `${b.runs} run${b.runs === 1 ? '' : 's'}` }
  }
}

/** One plain-English sentence describing how the match stands right now. */
export function situationText(p: {
  inningsKey: string; innings: InningsSummary; maxOvers?: number | null; target?: number | null
  battingName: string; bowlingName: string
}): string {
  const { innings, battingName: bat, bowlingName: bowl } = p
  const wicketsLeft = Math.max(MAX_WICKETS - innings.wickets, 0)
  const ballsLeft = p.maxOvers ? Math.max(p.maxOvers * BALLS_PER_OVER - innings.legal_balls, 0) : null
  if (innings.completed) {
    return p.inningsKey === '1'
      ? `${bat} have finished batting on ${innings.runs}/${innings.wickets}. ${bowl} will bat next and try to beat that.`
      : 'This innings is over.'
  }
  if (p.inningsKey === '2' && p.target != null) {
    const need = innings.required_runs ?? Math.max(p.target - innings.runs, 0)
    if (need <= 0) return `${bat} have reached the target and won the match.`
    const left = innings.balls_remaining ?? ballsLeft
    if (left === 0) return `All overs are bowled and ${bat} are still ${plural(need, 'run')} short.`
    return `${bat} need ${plural(need, 'more run')} to win${left != null ? ` from ${plural(left, 'ball')}` : ''}, and have ${plural(wicketsLeft, 'wicket')} left.`
  }
  return `${bat} are batting first: ${plural(innings.runs, 'run')} scored, ${plural(innings.wickets, 'wicket')} lost`
    + `${ballsLeft != null ? `, ${plural(ballsLeft, 'ball')} left` : ''}. ${bowl} will then try to beat this score.`
}

const pct = (value: number, total: number) => (total > 0 ? Math.max(0, Math.min(100, Math.round((value / total) * 100))) : 0)

const Progress = ({ label, text, value, tone }: { label: string; text: string; value: number; tone: 'blue' | 'red' | 'green' }) => (
  <div className="ls2-progress">
    <div className="ls2-progress__top"><span>{label}</span><strong>{text}</strong></div>
    <div className="ls2-progress__track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div className={`ls2-progress__fill is-${tone}`} style={{ width: `${value}%` }} />
    </div>
  </div>
)

// ── 1. Scoreboard ───────────────────────────────────────────────────────────
export interface ScoreboardProps {
  isLive: boolean
  statusLabel: string
  inningsKey?: string                    // '1' | '2' once scoring has started
  fixture: string                        // "2026-11-25 · 10:30 · Venue"
  tournament: string
  teamAName: string
  teamBName: string
  levelText: string
  formatText: string
  innings?: InningsSummary               // the innings being played now
  firstInnings?: InningsSummary
  target?: number | null
  maxOvers?: number | null
  battingName?: string
  bowlingName?: string
  situationOverride?: string            // e.g. the final result once the match is completed
}

export function Scoreboard(p: ScoreboardProps) {
  const { innings, inningsKey, maxOvers } = p
  const started = !!innings && !!inningsKey
  const secondInnings = inningsKey === '2'
  const totalBalls = maxOvers ? maxOvers * BALLS_PER_OVER : 0
  const wicketsLeft = innings ? Math.max(MAX_WICKETS - innings.wickets, 0) : 0
  const need = innings && secondInnings && p.target != null ? (innings.required_runs ?? Math.max(p.target - innings.runs, 0)) : 0
  const ballsLeft = innings ? (innings.balls_remaining ?? (totalBalls ? Math.max(totalBalls - innings.legal_balls, 0) : null)) : null

  return (
    <section className="ls2-hero" aria-label="Match scoreboard">
      <div className="ls2-hero__top">
        <div className="ls2-hero__badges">
          <span className="ls2-hero__icon"><SportsCricketIcon fontSize="small" /></span>
          <span className={`ls2-pill ${p.isLive ? 'is-live' : ''}`}>{p.statusLabel}</span>
          {started && <span className="ls2-pill">Innings {inningsKey} of 2</span>}
        </div>
        <div className="ls2-hero__fixture">{p.fixture}</div>
      </div>

      <div className="ls2-hero__eyebrow">{p.tournament}</div>
      <h1 className="ls2-hero__title">{p.teamAName} <span>vs</span> {p.teamBName}</h1>

      {started && innings ? (
        <>
          <div className="ls2-teams">
            <div className="ls2-team is-batting">
              <div className="ls2-team__tag">{p.isLive ? 'Batting now' : 'Batted'}</div>
              <div className="ls2-team__name">{p.battingName}</div>
              <div className="ls2-team__score" aria-label={`${innings.runs} runs for ${innings.wickets} wickets`}>
                {innings.runs}<span>/{innings.wickets}</span>
              </div>
              <div className="ls2-team__sub">
                {innings.overs_display}{maxOvers ? ` of ${maxOvers}` : ''} overs bowled · {plural(wicketsLeft, 'wicket')} left
              </div>
              <div className="ls2-team__explain">{innings.runs} runs scored, {innings.wickets} batter{innings.wickets === 1 ? '' : 's'} out</div>
            </div>
            <div className="ls2-team">
              <div className="ls2-team__tag">{p.isLive ? 'Bowling now' : 'Bowled'}</div>
              <div className="ls2-team__name">{p.bowlingName}</div>
              {secondInnings && p.firstInnings ? (
                <>
                  <div className="ls2-team__score is-small">{p.firstInnings.runs}<span>/{p.firstInnings.wickets}</span></div>
                  <div className="ls2-team__sub">Scored in the 1st innings ({p.firstInnings.overs_display} overs)</div>
                </>
              ) : (
                <>
                  <div className="ls2-team__score is-small is-muted">Yet to bat</div>
                  <div className="ls2-team__sub">Will chase after this innings</div>
                </>
              )}
            </div>
          </div>

          <div className="ls2-situation" role="status" aria-live="polite">
            <InfoOutlinedIcon fontSize="small" />
            <span>{p.situationOverride ?? situationText({
              inningsKey: inningsKey!, innings, maxOvers, target: p.target,
              battingName: p.battingName ?? 'The batting team', bowlingName: p.bowlingName ?? 'The other team',
            })}</span>
          </div>

          {secondInnings && p.target != null && (
            <div className="ls2-chase" aria-label="Chase details">
              <div><span>Target</span><strong>{p.target}</strong><em>runs to win</em></div>
              <div><span>Still needed</span><strong>{need}</strong><em>more runs</em></div>
              <div><span>Balls left</span><strong>{ballsLeft ?? '—'}</strong><em>{ballsLeft != null ? `${(ballsLeft / BALLS_PER_OVER).toFixed(1)} overs` : ''}</em></div>
              <div><span>Required rate</span><strong>{innings.required_run_rate != null ? innings.required_run_rate : '—'}</strong><em>runs per over</em></div>
            </div>
          )}

          <div className="ls2-progress-list">
            {totalBalls > 0 && (
              <Progress label="Overs used" text={`${innings.overs_display} / ${maxOvers}`} value={pct(innings.legal_balls, totalBalls)} tone="blue" />
            )}
            <Progress label="Batters out" text={`${innings.wickets} / ${MAX_WICKETS}`} value={pct(innings.wickets, MAX_WICKETS)} tone="red" />
            {secondInnings && p.target != null && (
              <Progress label="Runs scored toward target" text={`${innings.runs} / ${p.target}`} value={pct(innings.runs, p.target)} tone="green" />
            )}
          </div>
        </>
      ) : (
        <div className="ls2-notstarted">Teams are ready — set up the match below to begin scoring.</div>
      )}

      <details className="ls2-glossary">
        <summary>New to cricket? What do these words mean?</summary>
        <ul>
          <li><b>Runs</b> - the points a team scores. The team with more runs wins.</li>
          <li><b>Wicket / out</b> - a batter who has been dismissed. 10 outs ends an innings. <b>94/8</b> means 94 runs, 8 out.</li>
          <li><b>Over</b> - a set of 6 balls bowled. A 10-over match gives each team 60 balls.</li>
          <li><b>Innings</b> - one team's turn to bat. Each team gets one innings; the second team chases the <b>target</b>.</li>
        </ul>
      </details>

      <div className="ls2-tiles">
        <div className="ls2-tile"><span>Level</span><strong>{p.levelText}</strong></div>
        <div className="ls2-tile"><span>Format</span><strong>{p.formatText}</strong></div>
        <div className="ls2-tile" title="Average runs scored per over"><span>Run rate</span><strong>{innings ? Number(innings.run_rate ?? 0).toFixed(2) : '—'}</strong></div>
        <div className="ls2-tile"><span>Target</span><strong>{secondInnings && p.target != null ? p.target : '—'}</strong></div>
      </div>
    </section>
  )
}

// ── 2. This over, ball by ball ─────────────────────────────────────────────
export function OverTracker({ balls, overNumber, maxOvers }: { balls: BallHistoryEntry[]; overNumber: string | null; maxOvers?: number | null }) {
  const legal = balls.filter(b => b.legal).length
  const runs = balls.reduce((s, b) => s + b.runs, 0)
  const wickets = balls.filter(b => b.wicket).length
  const empty = Math.max(BALLS_PER_OVER - legal, 0)
  const last = balls[balls.length - 1]
  return (
    <section className="ls2-card" aria-label="Current over">
      <div className="ls2-card__head">
        <div>
          <div className="ls2-kicker">This over</div>
          <h2 className="ls2-card__title">{overNumber ? `Over ${overNumber}${maxOvers ? ` of ${maxOvers}` : ''}` : 'No balls bowled yet'}</h2>
        </div>
        {overNumber && <div className="ls2-over-sum"><strong>{runs}</strong> {runs === 1 ? 'run' : 'runs'}{wickets ? <> · <b>{plural(wickets, 'wicket')}</b></> : null}</div>}
      </div>
      <div className="ls2-over" role="list" aria-label="Balls of this over, in order">
        {balls.map((b, i) => {
          const chip = ballChip(b)
          return <span key={`${b.over_ball}-${i}`} role="listitem" className={`ls2-ball is-${chip.kind}`} title={`${b.over_ball}: ${chip.title}`}>{chip.text}</span>
        })}
        {Array.from({ length: empty }).map((_, i) => <span key={`e${i}`} className="ls2-ball is-empty" aria-hidden="true" />)}
      </div>
      <p className="ls2-over-last">
        {last ? <>Last ball <b>{last.over_ball}</b>: {last.batsman} — {ballOutcomeText(last)}{last.wicket_type ? ` (${last.wicket_type})` : ''}</>
          : 'The first ball has not been recorded. Tap a scoring button to begin.'}
      </p>
      <div className="ls2-legend" aria-label="What the balls mean">
        <span><i className="ls2-ball is-dot mini" />0 no runs</span>
        <span><i className="ls2-ball is-four mini" />4 four</span>
        <span><i className="ls2-ball is-six mini" />6 six</span>
        <span><i className="ls2-ball is-wicket mini" />W wicket</span>
        <span><i className="ls2-ball is-extra mini" />Wd / Nb / B / Lb extras</span>
      </div>
    </section>
  )
}

// ── 3. Players at the crease ───────────────────────────────────────────────
const photo = (m?: TeamMemberItem | null) => m?.profile_photo_url || undefined

export interface CreaseProps {
  striker: { name?: string | null; member?: TeamMemberItem; stat?: BatsmanStat }
  nonStriker: { name?: string | null; member?: TeamMemberItem; stat?: BatsmanStat }
  bowler: { name?: string | null; member?: TeamMemberItem; stat?: BowlerStat }
  innings: InningsSummary
}

export function CreaseCards({ striker, nonStriker, bowler, innings }: CreaseProps) {
  const bat = (role: string, hint: string, v: CreaseProps['striker'], onStrike: boolean) => (
    <div className={`ls2-player ${onStrike ? 'is-striker' : ''}`}>
      <div className="ls2-player__id">
        <Avatar src={photo(v.member)} alt={v.name || 'Batter'} sx={{ width: 48, height: 48, fontWeight: 900 }}>{v.name?.charAt(0)?.toUpperCase()}</Avatar>
        <div>
          <div className="ls2-player__role">{role}{onStrike ? ' ★' : ''}</div>
          <div className="ls2-player__name">{v.name || '—'}</div>
          <div className="ls2-player__hint">{hint}</div>
        </div>
      </div>
      <div className="ls2-player__big">{v.stat?.runs ?? 0}<span>({v.stat?.balls ?? 0} balls)</span></div>
      <dl className="ls2-player__stats">
        <div><dt>Fours</dt><dd>{v.stat?.fours ?? 0}</dd></div>
        <div><dt>Sixes</dt><dd>{v.stat?.sixes ?? 0}</dd></div>
        <div title="Runs scored per 100 balls"><dt>Strike rate</dt><dd>{(v.stat?.sr ?? 0).toFixed(1)}</dd></div>
      </dl>
    </div>
  )
  const bs = bowler.stat
  return (
    <section className="ls2-card" aria-label="Players on the field">
      <div className="ls2-card__head">
        <div>
          <div className="ls2-kicker">On the field</div>
          <h2 className="ls2-card__title">Who is playing now</h2>
        </div>
      </div>
      <div className="ls2-players">
        {bat('Batter on strike', 'Facing the ball', striker, true)}
        {bat('Batter at other end', 'Waiting, will swap after odd runs', nonStriker, false)}
        <div className="ls2-player is-bowler">
          <div className="ls2-player__id">
            <Avatar src={photo(bowler.member)} alt={bowler.name || 'Bowler'} sx={{ width: 48, height: 48, fontWeight: 900 }}>{bowler.name?.charAt(0)?.toUpperCase()}</Avatar>
            <div>
              <div className="ls2-player__role">Bowler</div>
              <div className="ls2-player__name">{bowler.name || '—'}</div>
              <div className="ls2-player__hint">Bowling this over</div>
            </div>
          </div>
          <dl className="ls2-player__stats is-four">
            <div><dt>Overs</dt><dd>{oversText(bs?.balls ?? 0)}</dd></div>
            <div><dt>Runs given</dt><dd>{bs?.runs ?? 0}</dd></div>
            <div><dt>Wickets</dt><dd>{bs?.wickets ?? 0}</dd></div>
            <div title="Average runs given per over"><dt>Economy</dt><dd>{(bs?.economy ?? 0).toFixed(1)}</dd></div>
          </dl>
        </div>
      </div>
      {(innings.partnership.balls > 0 || innings.last_wicket) && (
        <ul className="ls2-notes">
          {innings.partnership.balls > 0 && (
            <li><b>Partnership:</b> the two batters now together have added {plural(innings.partnership.runs, 'run')} from {plural(innings.partnership.balls, 'ball')}.</li>
          )}
          {innings.last_wicket && (
            <li>
              <b>Last wicket:</b> {innings.last_wicket.batsman} was out for {innings.last_wicket.batsman_runs} ({innings.last_wicket.batsman_balls} balls),
              bowler {innings.last_wicket.bowler}. Team was {innings.last_wicket.team_score}/{innings.last_wicket.team_wickets} after {innings.last_wicket.overs_display} overs.
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

// ── 4. Scorer pad ──────────────────────────────────────────────────────────
const RUNS: { event: BallEvent; big: string; small: string; tone: string }[] = [
  { event: '0', big: '0', small: 'No run', tone: 'dot' },
  { event: '1', big: '1', small: 'run', tone: 'run' },
  { event: '2', big: '2', small: 'runs', tone: 'run' },
  { event: '3', big: '3', small: 'runs', tone: 'run' },
  { event: '4', big: '4', small: 'FOUR', tone: 'four' },
  { event: '6', big: '6', small: 'SIX', tone: 'six' },
]
const EXTRAS: { event: BallEvent; title: string; why: string; effect: string }[] = [
  { event: 'wd', title: 'Wide', why: 'Ball too wide to hit', effect: '+1 run · bowled again' },
  { event: 'nb', title: 'No Ball', why: 'Illegal delivery', effect: '+1 run · bowled again' },
  { event: 'b', title: 'Bye', why: 'Batter missed, they ran', effect: '+1 run · counts as a ball' },
  { event: 'lb', title: 'Leg Bye', why: 'Hit the body, they ran', effect: '+1 run · counts as a ball' },
]

export interface ScorerPadProps {
  strikerName?: string | null
  bowlerName?: string | null
  locked: boolean                        // buttons disabled (busy / wicket pop-up / next bowler needed)
  busy: boolean
  lockReason?: string
  inningsKey: string
  lastBallText?: string                  // e.g. "2.3 · 4 Runs"
  canUndo: boolean
  onHit: (event: BallEvent) => void
  onUndo: () => void
  onEndInnings: () => void
  onEndMatch: () => void
  children?: ReactNode                   // "choose the next bowler" control, rendered by the page
}

export function ScorerPad(p: ScorerPadProps) {
  return (
    <section className="ls2-card ls2-pad" aria-label="Scoring buttons">
      <div className="ls2-card__head">
        <div>
          <div className="ls2-kicker">Scorer panel</div>
          <h2 className="ls2-card__title">Record this ball</h2>
          <p className="ls2-sub"><b>{p.strikerName || 'The batter'}</b> is facing <b>{p.bowlerName || 'the bowler'}</b>. After every ball, tap <u>one</u> button below.</p>
        </div>
      </div>

      {p.children}

      {p.locked && p.lockReason && <div className="ls2-lock" role="status">{p.lockReason}</div>}

      <div className="ls2-group-label"><b>Step 1</b> Runs hit by the batter</div>
      <div className="ls2-runs">
        {RUNS.map(r => (
          <ButtonBase
            key={r.event} focusRipple disabled={p.locked}
            className={`ls2-btn ls2-run is-${r.tone}`}
            aria-label={r.event === '0' ? 'No runs, dot ball' : `${r.big} ${r.big === '1' ? 'run' : 'runs'}${r.event === '4' ? ' (four)' : r.event === '6' ? ' (six)' : ''}`}
            onClick={() => p.onHit(r.event)}
          >
            <strong>{r.big}</strong><span>{r.small}</span>
          </ButtonBase>
        ))}
      </div>

      <div className="ls2-group-label"><b>Or</b> Extras — bonus runs not hit by the batter</div>
      <div className="ls2-extras">
        {EXTRAS.map(x => (
          <ButtonBase key={x.event} focusRipple disabled={p.locked} className="ls2-btn ls2-extra" onClick={() => p.onHit(x.event)}
            aria-label={`${x.title}: ${x.why}. ${x.effect}`}>
            <strong>{x.title}</strong>
            <span>{x.why}</span>
            <em>{x.effect}</em>
          </ButtonBase>
        ))}
      </div>

      <div className="ls2-group-label"><b>Or</b> Wicket — a batter is out</div>
      <ButtonBase focusRipple disabled={p.locked} className="ls2-btn ls2-wicket" onClick={() => p.onHit('w')} aria-label="Wicket: a batter is out">
        <strong>WICKET</strong>
        <span>You will choose who is out, how, and who bats next</span>
      </ButtonBase>

      <div className="ls2-controls">
        <div className="ls2-controls__row">
          <ButtonBase focusRipple disabled={p.busy || !p.canUndo} className="ls2-btn ls2-undo" onClick={p.onUndo} aria-label="Undo the last ball">
            <UndoIcon fontSize="small" />
            <span><strong>Undo last ball</strong>{p.lastBallText ? <em>Removes {p.lastBallText}</em> : <em>Nothing to undo yet</em>}</span>
          </ButtonBase>
        </div>
        <div className="ls2-controls__row is-end">
          <div className="ls2-controls__text">
            <strong>Innings controls</strong>
            <span>
              {p.inningsKey === '1'
                ? 'Use "End 1st innings" when all overs are bowled or the team is all out. You will choose the 2nd-innings players next.'
                : 'Use "End match" when the chase is decided to save the final result.'}
            </span>
          </div>
          <div className="ls2-controls__buttons">
            <ButtonBase focusRipple disabled={p.busy} className="ls2-btn ls2-end" onClick={p.onEndInnings}>
              <FlagOutlinedIcon fontSize="small" />{p.inningsKey === '1' ? 'End 1st innings' : 'End innings'}
            </ButtonBase>
            {p.inningsKey === '2' && (
              <ButtonBase focusRipple disabled={p.busy} className="ls2-btn ls2-endmatch" onClick={p.onEndMatch}>End match</ButtonBase>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
