import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Avatar, Box, Button, Card, CardContent, Chip, Container, Divider, IconButton, Stack, TextField, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import GroupsIcon from '@mui/icons-material/Groups'
import toast from 'react-hot-toast'
import { createTeam, getEvent, getEvents, getTeams } from '../../api/games'
import { isIncomplete } from './RegistrationBanner'
import { authApi } from '../../api/auth'
import type { EventItem, TeamSponsor } from '../../api/games'
import { useAuthStore } from '../../store/authStore'
import { sportMeta } from './sportMeta'

// Indian mobile number: exactly 10 digits, starting with 6-9 — matches the
// backend's TeamCreateSerializer.validate_contact_number.
const isValidIndianMobile = (value: string) => /^[6-9]\d{9}$/.test(value)

// Strips everything but digits and hard-caps at 10 characters, so the field
// can never hold more than a bare 10-digit Indian mobile number — typing
// past the 10th digit, or pasting a longer string, is simply ignored.
const sanitizeMobileInput = (value: string) => value.replace(/\D/g, '').slice(0, 10)

// DRF error payloads come in a few different shapes depending on where the
// validation failed: {"detail": "..."} for permission/lookup errors,
// {"field_name": ["msg"]} for field-level errors, and
// {"non_field_errors": ["msg"]} for serializer-wide validate() checks (e.g.
// duplicate team name, already-a-leader). This pulls out the first useful
// message from whichever shape is present instead of only checking
// `.detail`, which was silently swallowing the real reason.
const extractErrorMessage = (data: any): string | null => {
  if (!data || typeof data !== 'object') return null
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length) return data.non_field_errors[0]
  for (const key of Object.keys(data)) {
    const val = data[key]
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0]
    if (typeof val === 'string') return val
  }
  return null
}

export function CreateTeamPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  // Login now returns the mobile number too, but users can already have an
  // older persisted auth-store snapshot from before that field was included.
  // Keep a page-local authoritative leader profile so Create Team works for
  // both a brand-new beneficiary and an already logged-in legacy session.
  const [leaderUser, setLeaderUser] = useState(user)
  const [event, setEvent] = useState<EventItem | null>(null)
  const [form, setForm] = useState({ name: '', description: '', contact_number: sanitizeMobileInput(user?.mobile ?? ''), email: user?.email ?? '' })
  // Optional: left blank, the Team Leader is automatically the Team Manager.
  const [manager, setManager] = useState({ name: '', mobile: '', email: '' })
  // Optional: zero, one or many sponsors. No rows = no sponsors = no error.
  const [sponsors, setSponsors] = useState<TeamSponsor[]>([])
  const [logo, setLogo] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingLeader, setCheckingLeader] = useState(true)

  // A plain ref, not state — refs update synchronously and are readable
  // immediately, so a second click that lands before React has re-rendered
  // the disabled button is still caught. State-driven `disabled={loading}`
  // alone leaves a tiny race window where a fast double-click/double-tap
  // fires two submits: the first creates the team successfully, the second
  // fails right after with a "already exists" style error — and that error
  // toast/banner shows even though the team was, in fact, created fine.
  const submittingRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    // `user` is normally enough.  A freshly created beneficiary used to get
    // a partial login payload with no mobile number, and older persisted
    // sessions can still contain that old shape after deployment.  Recover
    // only when a field required by Create Team is missing, using the existing
    // authenticated profile endpoint — no duplicate user/profile is created.
    const hasRequiredLeaderData = !!(user?.id && user?.full_name && user?.email && user?.mobile)
    if (hasRequiredLeaderData) {
      setLeaderUser(user)
      return () => { cancelled = true }
    }

    authApi.getProfile()
      .then(res => {
        if (cancelled) return
        const profile = res.data
        setLeaderUser(profile)
        setForm(current => ({
          ...current,
          // Never overwrite something the user already typed.
          contact_number: current.contact_number || sanitizeMobileInput(profile?.mobile ?? ''),
          email: current.email || profile?.email || '',
        }))
      })
      .catch(err => {
        // Do not replace the existing Create Team UI with a new error state.
        // The submit API remains authoritative; this log is for the real
        // console/network diagnosis if profile loading itself fails.
        console.error('Unable to load current user profile for Create Team:', err?.response?.status, err?.response?.data ?? err)
      })

    return () => { cancelled = true }
  }, [user?.id, user?.full_name, user?.email, user?.mobile])

  useEffect(() => {
    if (!id) return
    getEvent(Number(id)).then(setEvent).catch(console.error)
    // Rule: a user can only be on one team across the WHOLE sport (every
    // Cricket event, not just this one) — as leader or as any accepted
    // member (Player/Substitute/Umpire/Score Card Mentor). The backend is
    // authoritative (TeamCreateSerializer.validate); this is just an early,
    // friendlier warning before they fill out the form.
    Promise.all([getEvents(), getTeams()])
      .then(([events, teams]) => {
        const thisEvent = events.find(e => e.id === Number(id))
        if (!thisEvent) return
        const sportEventIds = new Set(events.filter(e => e.event_type === thisEvent.event_type).map(e => e.id))
        const currentLeader = leaderUser ?? user
        const already = currentLeader && teams.find(t =>
          sportEventIds.has(t.event) && (t.team_leader === currentLeader.id || t.members?.some(m => m.user === currentLeader.id && m.status === 'accepted')),
        )
        if (already && already.team_leader === currentLeader!.id && isIncomplete(already)) {
          // An unfinished registration is saved - take the leader back to it instead of showing an error.
          toast('You have an unfinished team registration. Continue where you left off.', { icon: '📝' })
          navigate(`/app/games/teams/${already.id}`, { replace: true })
          return
        }
        if (already) {
          setError(
            already.team_leader === currentLeader!.id
              ? `You already lead a ${thisEvent.event_type} team ("${already.name}"). A user can create/lead only one ${thisEvent.event_type} team.`
              : `You're already a member of "${already.name}" in ${thisEvent.event_type}. A user can only be on one ${thisEvent.event_type} team.`,
          )
        }
      })
      .catch(console.error)
      .finally(() => setCheckingLeader(false))
  }, [id, user, leaderUser])

  const meta = event ? sportMeta(event.event_type) : null

  const handleLogoChange = (file: File | null) => {
    setLogo(file)
    setLogoPreview(file ? URL.createObjectURL(file) : null)
  }

  const updateField = (patch: Partial<typeof form>) => {
    setForm(f => ({ ...f, ...patch }))
    // Clear any previous submit error as soon as the user starts fixing the
    // form — otherwise a stale "duplicate name" / "already a leader" error
    // stays on screen even after the field that caused it has changed.
    setError('')
  }

  const updateSponsor = (i: number, patch: Partial<TeamSponsor>) => {
    setSponsors(list => list.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))
    setError('')
  }

  const leaderName = leaderUser?.full_name ?? user?.full_name ?? 'Team Leader'
  const hasManager = !!manager.name.trim()
  const namedSponsors = sponsors.filter(s => s.name.trim())

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (error) return
    if (submittingRef.current) return
    if (!isValidIndianMobile(form.contact_number)) {
      setError('Enter a valid 10-digit Indian mobile number (e.g. 9876543210).')
      return
    }
    if (manager.name.trim() && manager.mobile && !isValidIndianMobile(manager.mobile)) {
      setError('Manager mobile: enter a valid 10-digit Indian mobile number, or leave it blank.')
      return
    }
    // Rows the user never filled in are simply ignored - sponsorship is optional.
    const filledSponsors = sponsors.filter(s => (s.name || s.contact_person || s.contact_number || s.email || '').trim())
    if (filledSponsors.some(s => !s.name.trim())) {
      setError('Add a name for each sponsor, or remove the empty sponsor row.')
      return
    }
    if (filledSponsors.some(s => s.contact_number && !isValidIndianMobile(s.contact_number))) {
      setError('Sponsor contact number must be a valid 10-digit mobile number, or left blank.')
      return
    }
    submittingRef.current = true
    setLoading(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('event', String(id))
      fd.append('name', form.name)
      fd.append('description', form.description)
      fd.append('contact_number', form.contact_number)
      fd.append('email', form.email)
      if (logo) fd.append('logo', logo)
      if (manager.name.trim()) {
        fd.append('manager_name', manager.name.trim())
        fd.append('manager_mobile', manager.mobile)
        fd.append('manager_email', manager.email.trim())
      }
      if (filledSponsors.length) fd.append('sponsors', JSON.stringify(filledSponsors))
      const team = await createTeam(fd)
      if (!team || typeof team.id !== 'number') {
        console.error('Team was created but the response had no numeric id:', team)
        setError('Team was created, but the server response was in an unexpected format. Please open "All Teams" to find it, and check the browser console for details.')
        return
      }
      toast.success('Team saved. Add all 15 members (11 players + 4 substitutes) and submit to finish registration.')
      navigate(`/app/games/teams/${team.id}`)
    } catch (err: any) {
      console.error('Create team failed:', err?.response?.status, err?.response?.data ?? err)
      const status = err?.response?.status
      const parsed = extractErrorMessage(err?.response?.data)
      if (parsed) {
        setError(parsed)
      } else if (!err?.response) {
        // The request never got a response at all — a network error, CORS
        // block, or the API host being unreachable. This is the same class
        // of failure as the events list going silently blank: worth saying
        // out loud instead of a generic dead-end message.
        setError('Could not reach the server. Check your connection, or that the app is pointed at the right API URL, and try again.')
      } else if (status && status >= 500) {
        setError(`The server hit an internal error (${status}) while creating the team. Please try again, or check the server logs / browser console for details.`)
      } else if (status) {
        setError(`Unable to create team (server responded with status ${status}). Check the browser console for the full response.`)
      } else {
        setError('Unable to create team.')
      }
    } finally {
      setLoading(false)
      submittingRef.current = false
    }
  }

  return (
    <Box className="v2l-cricket-page" sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="md">
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2, color: '#475569' }}>Back</Button>


        <Card sx={{ borderRadius: 3, boxShadow: '0 14px 36px rgba(15, 23, 42, 0.12)', border: '1px solid #e2e8f0' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 1.5 }}>
              <Avatar sx={{ width: 48, height: 48, bgcolor: meta?.color ?? '#0ea5e9' }}><GroupsIcon /></Avatar>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>Create Team</Typography>
                <Typography color="text.secondary" variant="body2">Step 2 of 5 — you'll become the team leader.</Typography>
              </Box>
            </Stack>

            {event && meta && (
              <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap' }}>
                <Chip icon={<meta.icon sx={{ fontSize: 16 }} />} label={event.name} sx={{ bgcolor: `${meta.color}1a`, color: meta.color, fontWeight: 700 }} />
                <Chip label={`${meta.teamSize} players required`} variant="outlined" />
              </Stack>
            )}

            {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2.5}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar src={logoPreview ?? undefined} sx={{ width: 64, height: 64, bgcolor: '#0ea5e9', fontSize: 24 }}>
                    {form.name.slice(0, 1) || 'T'}
                  </Avatar>
                  <Button variant="outlined" component="label">
                    {logo ? logo.name : 'Upload Team Logo'}
                    <input hidden type="file" accept="image/*" onChange={e => handleLogoChange(e.target.files?.[0] ?? null)} />
                  </Button>
                </Stack>

                <TextField label="Team Name" required fullWidth value={form.name} onChange={e => updateField({ name: e.target.value })} />
                <TextField label="Team Description (optional)" multiline minRows={3} fullWidth value={form.description} onChange={e => updateField({ description: e.target.value })} />

                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>Team Leader (you)</Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 1 }}>
                    <TextField label="Team Leader Name" fullWidth disabled value={leaderUser?.full_name ?? user?.full_name ?? ''} size="small" />
                    <TextField label="Team Leader ID" fullWidth disabled value={leaderUser?.id ?? user?.id ?? ''} size="small" />
                  </Stack>
                </Box>

                <TextField
                  label="Contact Number"
                  required
                  fullWidth
                  value={form.contact_number}
                  onChange={e => updateField({ contact_number: sanitizeMobileInput(e.target.value) })}
                  inputMode="numeric"
                  placeholder="9876543210"
                  helperText="10-digit Indian mobile number only"
                />
                <TextField label="Email (optional)" type="email" fullWidth value={form.email} onChange={e => updateField({ email: e.target.value })} />

                {/* Team Manager (Optional) */}
                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                    <Typography sx={{ fontWeight: 800 }}>Team Manager</Typography>
                    <Chip size="small" label="Optional" />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    No separate manager? Leave this blank — the Team Leader ({leaderName}) will automatically be the Team Manager.
                  </Typography>
                  <Stack spacing={2}>
                    <TextField label="Manager Name" size="small" fullWidth value={manager.name} onChange={e => { setManager(m => ({ ...m, name: e.target.value })); setError('') }} />
                    {hasManager && (
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField label="Manager Mobile (optional)" size="small" fullWidth value={manager.mobile} inputMode="numeric"
                          onChange={e => { setManager(m => ({ ...m, mobile: sanitizeMobileInput(e.target.value) })); setError('') }} />
                        <TextField label="Manager Email (optional)" size="small" type="email" fullWidth value={manager.email}
                          onChange={e => { setManager(m => ({ ...m, email: e.target.value })); setError('') }} />
                      </Stack>
                    )}
                  </Stack>
                </Box>

                {/* Sponsors (Optional) */}
                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                    <Typography sx={{ fontWeight: 800 }}>Sponsors</Typography>
                    <Chip size="small" label="Optional" />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Sponsorship is not compulsory. Add none, one or several sponsors.
                  </Typography>
                  <Stack spacing={2}>
                    {sponsors.map((s, i) => (
                      <Box key={i} sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fff', border: '1px solid #e2e8f0' }}>
                        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>SPONSOR {i + 1}</Typography>
                          <IconButton size="small" aria-label={`Remove sponsor ${i + 1}`} onClick={() => setSponsors(list => list.filter((_, idx) => idx !== i))}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                        <Stack spacing={1.5}>
                          <TextField label="Sponsor Name" size="small" fullWidth value={s.name} onChange={e => updateSponsor(i, { name: e.target.value })} />
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                            <TextField label="Contact Person (optional)" size="small" fullWidth value={s.contact_person ?? ''} onChange={e => updateSponsor(i, { contact_person: e.target.value })} />
                            <TextField label="Contact Number (optional)" size="small" fullWidth inputMode="numeric" value={s.contact_number ?? ''} onChange={e => updateSponsor(i, { contact_number: sanitizeMobileInput(e.target.value) })} />
                          </Stack>
                          <TextField label="Email (optional)" size="small" type="email" fullWidth value={s.email ?? ''} onChange={e => updateSponsor(i, { email: e.target.value })} />
                        </Stack>
                      </Box>
                    ))}
                    <Button startIcon={<AddIcon />} variant="outlined" sx={{ alignSelf: 'flex-start' }}
                      onClick={() => setSponsors(list => [...list, { name: '' }])}>
                      Add Sponsor
                    </Button>
                  </Stack>
                </Box>

                {/* Live preview of what will be shown */}
                <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#1d4ed8', textTransform: 'uppercase', letterSpacing: 0.5 }}>Team Preview</Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}><b>Team:</b> {form.name || '—'}</Typography>
                  <Typography variant="body2"><b>Team Leader:</b> {leaderName}</Typography>
                  <Typography variant="body2">
                    <b>Team Manager:</b> {hasManager ? manager.name.trim() : `${leaderName} (Team Leader — automatic)`}
                  </Typography>
                  <Typography variant="body2"><b>Sponsors:</b> {namedSponsors.length ? namedSponsors.map(s => s.name.trim()).join(', ') : 'Not added'}</Typography>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="caption" color="text.secondary">Squad: 11 players + 4 substitutes (added after the team is created).</Typography>
                </Box>

                <Button type="submit" variant="contained" size="large" disabled={loading || checkingLeader || !!error} sx={{ py: 1.3, fontWeight: 700 }}>
                  {loading ? 'Creating...' : 'Create Team →'}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
