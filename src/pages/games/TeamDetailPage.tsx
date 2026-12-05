import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert, Avatar, Box, Button, Card, CardContent, Checkbox, Chip, CircularProgress,
  Container, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, List,
  ListItem, ListItemAvatar, ListItemText, MenuItem, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import BarChartIcon from '@mui/icons-material/BarChart'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import HighlightOffIcon from '@mui/icons-material/HighlightOff'
import toast from 'react-hot-toast'
import {
  getTeam, getTeamMembers, getAvailableUsers, addMembers, removeMember, getEvent, updateTeam, updateTeamMemberDisplay,
  getChallenges, acceptChallenge, declineChallenge, resendChallenge,
  acceptTeamInvite, declineTeamInvite,
} from '../../api/games'
import type { TeamItem, TeamMemberItem, AvailableUser, EventItem, ChallengeRequestItem, TeamSponsor } from '../../api/games'
import { useAuthStore } from '../../store/authStore'
import { TeamManagerSponsors } from './TeamManagerSponsors'
import { RegistrationBanner, RegistrationChip, isIncomplete } from './RegistrationBanner'
import { ladderChallengeStage, isLadderChallenge } from './ladderChallengeStatus'
import { withdrawLadderChallenge } from '../../api/cricketLadder'
import { sportMeta, statusColor, challengeStatusMeta, TEAM_ROLE_OPTIONS, REQUIRED_PLAYERS, REQUIRED_SUBSTITUTES, REQUIRED_UMPIRES, REQUIRED_MENTORS } from './sportMeta'
import { useDevMode } from '../../hooks/useDevMode'
import { DevModeBadge } from './DevModeBadge'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'

// Per-selected-candidate role assignment used in the Add Members dialog:
// every member added must have a squad slot (Player/Substitute/Umpire/
// Score Card Mentor) chosen; Player/Substitute additionally need a playing
// role (Batsman/Bowler/All-Rounder) before the invite can be sent.
interface PendingAssignment {
  memberType: 'player' | 'substitute' | 'umpire' | 'mentor'
  position: string
  playerNumber: string
  playerPhoto: File | null
}

const PLAYER_PHOTO_ACCEPT = '.jpg,.jpeg,.png,image/jpeg,image/png'
const isValidPlayerPhoto = (file: File) => {
  const ext = file.name.toLowerCase().split('.').pop()
  const typeOk = !file.type || file.type === 'image/jpeg' || file.type === 'image/png'
  return typeOk && !!ext && ['jpg', 'jpeg', 'png'].includes(ext)
}

export function TeamDetailPage() {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const devMode = useDevMode()

  const [team, setTeam] = useState<TeamItem | null>(null)
  const [event, setEvent] = useState<EventItem | null>(null)
  const [members, setMembers] = useState<TeamMemberItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [addOpen, setAddOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [candidates, setCandidates] = useState<AvailableUser[]>([])
  const [candidatesLoading, setCandidatesLoading] = useState(false)
  const [selected, setSelected] = useState<number[]>([])
  const [assignments, setAssignments] = useState<Record<number, PendingAssignment>>({})
  const [saving, setSaving] = useState(false)
  // Synchronous guard (a ref, not state) against a fast double-click firing
  // two add-member requests before the button's disabled state has
  // re-rendered. Without this, the first request can succeed (invite sent)
  // while the second — now targeting someone already on this team — could
  // trip the backend's same-date conflict check and show a confusing error
  // even though the invite actually went through.
  const addSubmittingRef = useRef(false)

  const [incomingChallenges, setIncomingChallenges] = useState<ChallengeRequestItem[]>([])
  const [outgoingChallenges, setOutgoingChallenges] = useState<ChallengeRequestItem[]>([])
  const [challengeBusyId, setChallengeBusyId] = useState<number | null>(null)
  const [inviteResponseBusy, setInviteResponseBusy] = useState(false)

  // Reject dialog: rejecting an incoming challenge requires a reason.
  const [rejectTarget, setRejectTarget] = useState<ChallengeRequestItem | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  // Resend: after the opponent rejects the nominated umpire, the
  // challenger's leader must go replace their team's Umpire (via the
  // Squad list below — remove the old one, add + get acceptance on a new
  // one), then click Resend — no dialog/picker here, the umpire is
  // re-derived from the roster server-side.
  const [resendBusyId, setResendBusyId] = useState<number | null>(null)

  // Edit Team (Manage Team → Edit Team) — leader-only: rename the team and
  // update its description/contact/email/logo. Squad membership itself
  // (players, substitutes, umpire, mentor) is managed below via the
  // existing Add Members / Remove / role-edit controls.
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ name: '', description: '', contact_number: '', email: '', manager_name: '', manager_mobile: '', manager_email: '' })
  const [editSponsors, setEditSponsors] = useState<TeamSponsor[]>([])
  const [editLogo, setEditLogo] = useState<File | null>(null)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')

  const openEditDialog = () => {
    if (!team) return
    setEditForm({
      name: team.name, description: team.description ?? '',
      contact_number: team.contact_number ?? '', email: team.email ?? '',
      manager_name: team.manager_name ?? '', manager_mobile: team.manager_mobile ?? '', manager_email: team.manager_email ?? '',
    })
    setEditSponsors((team.sponsors ?? []).map(x => ({ ...x })))
    setEditLogo(null)
    setEditError('')
    setEditOpen(true)
  }

  const handleSaveTeam = async () => {
    if (!team) return
    setEditSaving(true)
    setEditError('')
    try {
      const fd = new FormData()
      fd.append('name', editForm.name)
      fd.append('description', editForm.description)
      fd.append('contact_number', editForm.contact_number)
      fd.append('email', editForm.email)
      // Manager is optional: an empty name hands the Team Manager role back to the Team Leader.
      fd.append('manager_name', editForm.manager_name.trim())
      fd.append('manager_mobile', editForm.manager_name.trim() ? editForm.manager_mobile : '')
      fd.append('manager_email', editForm.manager_name.trim() ? editForm.manager_email : '')
      // Sponsors are optional: blank rows are dropped, an empty list clears them.
      fd.append('sponsors', JSON.stringify(editSponsors.filter(x => (x.name || x.contact_person || x.contact_number || x.email || '').trim())))
      if (editLogo) fd.append('logo', editLogo)
      const updated = await updateTeam(team.id, fd)
      setTeam(updated)
      toast.success('Team details updated.')
      setEditOpen(false)
    } catch (err: any) {
      setEditError(err?.response?.data?.detail || err?.response?.data?.name?.[0] || err?.response?.data?.sponsors?.[0] || err?.response?.data?.manager_mobile?.[0] || 'Could not update the team.')
    } finally {
      setEditSaving(false)
    }
  }

  // Edit an existing Player/Substitute's display profile in place. This is
  // the same TeamMember row used by Match Setup / Live Score / Scorecard.
  const [roleEditTarget, setRoleEditTarget] = useState<TeamMemberItem | null>(null)
  const [roleEditValue, setRoleEditValue] = useState('')
  const [memberEditNumber, setMemberEditNumber] = useState('')
  const [memberEditPhoto, setMemberEditPhoto] = useState<File | null>(null)
  const [memberEditRemovePhoto, setMemberEditRemovePhoto] = useState(false)
  const [roleEditSaving, setRoleEditSaving] = useState(false)

  const openRoleEdit = (m: TeamMemberItem) => {
    setRoleEditTarget(m)
    setRoleEditValue(m.position || '')
    setMemberEditNumber(m.player_number || '')
    setMemberEditPhoto(null)
    setMemberEditRemovePhoto(false)
  }

  const selectMemberPhoto = (file: File | null) => {
    if (!file) return
    if (!isValidPlayerPhoto(file)) {
      toast.error('Player photo must be JPG, JPEG, or PNG.')
      return
    }
    setMemberEditPhoto(file)
    setMemberEditRemovePhoto(false)
  }

  const handleSaveRole = async () => {
    if (!team || !roleEditTarget || !roleEditValue) return
    setRoleEditSaving(true)
    try {
      await updateTeamMemberDisplay(team.id, roleEditTarget.id, {
        position: roleEditValue,
        player_number: memberEditNumber,
        player_photo: memberEditPhoto,
        remove_photo: memberEditRemovePhoto,
      })
      toast.success('Player details updated.')
      setRoleEditTarget(null)
      setMemberEditPhoto(null)
      setMemberEditRemovePhoto(false)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not update player details.')
    } finally {
      setRoleEditSaving(false)
    }
  }


  const load = async () => {
    if (!teamId) return
    setLoading(true)
    setLoadError('')
    try {
      const numericId = Number(teamId)
      if (!Number.isFinite(numericId)) {
        throw new Error(`"${teamId}" is not a valid team id.`)
      }
      const t = await getTeam(numericId)
      setTeam(t)
      const [ev, mem, challenges] = await Promise.all([
        getEvent(t.event),
        t.members ? Promise.resolve(t.members) : getTeamMembers(t.id),
        getChallenges().catch(() => [] as ChallengeRequestItem[]),
      ])
      setEvent(ev)
      setMembers(mem)
      setIncomingChallenges(
        challenges.filter(c => c.opponent_team === t.id && c.status === 'pending' && c.opponent_status === 'pending')
      )
      setOutgoingChallenges(
        challenges.filter(c => c.challenger_team === t.id)
      )
    } catch (err: any) {
      console.error('Failed to load team:', err?.response?.status, err?.response?.data ?? err)
      const status = err?.response?.status
      setLoadError(
        status === 404 ? `Team #${teamId} does not exist on the server.`
        : status === 401 || status === 403 ? 'You are not authorized to view this team. Please log in again.'
        : err?.message || 'Could not load this team — check your network connection and try again.'
      )
      toast.error('Could not load team.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [teamId])

  const isLeader = !!team && !!user && team.team_leader === user.id
  const acceptedMembers = members.filter(m => m.status === 'accepted')
  const pendingMembers = members.filter(m => m.status === 'pending')
  const acceptedPlayers = acceptedMembers.filter(m => m.member_type === 'player')
  const acceptedSubs = acceptedMembers.filter(m => m.member_type === 'substitute')
  const acceptedUmpires = acceptedMembers.filter(m => m.member_type === 'umpire')
  const acceptedMentors = acceptedMembers.filter(m => m.member_type === 'mentor')
  const pendingPlayers = pendingMembers.filter(m => m.member_type === 'player')
  const pendingSubs = pendingMembers.filter(m => m.member_type === 'substitute')
  const pendingUmpires = pendingMembers.filter(m => m.member_type === 'umpire')
  const pendingMentors = pendingMembers.filter(m => m.member_type === 'mentor')
  const playerSlotsLeft = Math.max(0, REQUIRED_PLAYERS - acceptedPlayers.length - pendingPlayers.length)
  const subSlotsLeft = Math.max(0, REQUIRED_SUBSTITUTES - acceptedSubs.length - pendingSubs.length)
  const umpireSlotsLeft = Math.max(0, REQUIRED_UMPIRES - acceptedUmpires.length - pendingUmpires.length)
  const mentorSlotsLeft = Math.max(0, REQUIRED_MENTORS - acceptedMentors.length - pendingMentors.length)
  const slotsLeft = playerSlotsLeft + subSlotsLeft + umpireSlotsLeft + mentorSlotsLeft
  const TOTAL_REQUIRED = REQUIRED_PLAYERS + REQUIRED_SUBSTITUTES + REQUIRED_UMPIRES + REQUIRED_MENTORS
  // Real squad-completeness — 11 accepted Players + 4 accepted Substitutes
  // + 1 accepted Umpire + 1 accepted Score Card Mentor = 17/17 — always the
  // true count, shown as-is in the progress bar. Every one of the 17 must
  // individually accept; there is no shortcut.
  const isFull = team ? (
    acceptedPlayers.length >= REQUIRED_PLAYERS
    && acceptedSubs.length >= REQUIRED_SUBSTITUTES
    && acceptedUmpires.length >= REQUIRED_UMPIRES
    && acceptedMentors.length >= REQUIRED_MENTORS
  ) : false
  // Whether the team may actually challenge right now. Comes straight from
  // the backend (Team.can_challenge) — identical to `isFull`, no relaxed
  // testing shortcut.
  const canChallenge = team ? (team.can_challenge ?? isFull) : false
  const myPendingInvite = user ? pendingMembers.find(m => m.user === user.id) : undefined
  // Mirrors the backend invite-notification text: always the squad slot
  // combined with the specific role (e.g. "Substitute - Bowler"), never
  // the role alone. Umpire/Score Card Mentor have no separate position,
  // so their role falls back to their type again ("Umpire - Umpire").
  const myInviteMemberTypeLabel = myPendingInvite?.member_type_display || 'Member'
  const myInviteRoleLabel = myPendingInvite?.position || myInviteMemberTypeLabel
  const myInviteCombinedLabel = `${myInviteMemberTypeLabel} - ${myInviteRoleLabel}`
  const meta = event ? sportMeta(event.event_type) : null

  const openAddDialog = async () => {
    if (!team) return
    setAddOpen(true)
    setSelected([])
    setAssignments({})
    setQuery('')
    setCandidatesLoading(true)
    try {
      const list = await getAvailableUsers(team.event)
      setCandidates(list)
    } catch (err) {
      console.error(err)
      toast.error('Could not load eligible members.')
    } finally {
      setCandidatesLoading(false)
    }
  }

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return candidates
    return candidates.filter(c => (c.full_name ?? '').toLowerCase().includes(q) || c.mobile?.includes(q) || c.email?.toLowerCase().includes(q))
  }, [candidates, query])

  // Which slot a newly-selected candidate should default into — whichever
  // bucket still has room, preferring Player > Substitute > Umpire > Mentor.
  const defaultOpenSlot = (): PendingAssignment['memberType'] =>
    playerSlotsLeft > 0 ? 'player' : subSlotsLeft > 0 ? 'substitute' : umpireSlotsLeft > 0 ? 'umpire' : 'mentor'

  const toggleSelect = (id: number) => {
    setSelected(prev => {
      if (prev.includes(id)) {
        setAssignments(a => {
          const next = { ...a }
          delete next[id]
          return next
        })
        return prev.filter(x => x !== id)
      }
      if (prev.length >= slotsLeft) return prev
      // Default new selections to whichever slot still has room.
      setAssignments(a => ({
        ...a,
        [id]: { memberType: defaultOpenSlot(), position: '', playerNumber: '', playerPhoto: null },
      }))
      return [...prev, id]
    })
  }

  const updateAssignment = (id: number, patch: Partial<PendingAssignment>) => {
    setAssignments(a => ({ ...a, [id]: { ...(a[id] ?? { memberType: 'player', position: '', playerNumber: '', playerPhoto: null }), ...patch } }))
  }

  // How many of the currently-selected candidates are assigned to each
  // slot — used to cap further picks against the real remaining room.
  const selectedPlayerCount = selected.filter(id => assignments[id]?.memberType === 'player').length
  const selectedSubCount = selected.filter(id => assignments[id]?.memberType === 'substitute').length
  const selectedUmpireCount = selected.filter(id => assignments[id]?.memberType === 'umpire').length
  const selectedMentorCount = selected.filter(id => assignments[id]?.memberType === 'mentor').length

  // Position (Batsman/Bowler/All-Rounder) is required for Player/Substitute
  // only — Umpire and Score Card Mentor have no playing role.
  const isPlayingSlot = (t?: PendingAssignment['memberType']) => t === 'player' || t === 'substitute'

  const canSubmitAdd = selected.length > 0
    && selected.every(id => !isPlayingSlot(assignments[id]?.memberType) || !!assignments[id]?.position)
    && selectedPlayerCount <= playerSlotsLeft
    && selectedSubCount <= subSlotsLeft
    && selectedUmpireCount <= umpireSlotsLeft
    && selectedMentorCount <= mentorSlotsLeft

  const selectNewPlayerPhoto = (userId: number, file: File | null) => {
    if (!file) return
    if (!isValidPlayerPhoto(file)) {
      toast.error('Player photo must be JPG, JPEG, or PNG.')
      return
    }
    updateAssignment(userId, { playerPhoto: file })
  }

  const handleAddMembers = async () => {
    if (!team || !canSubmitAdd) return
    if (addSubmittingRef.current) return
    addSubmittingRef.current = true
    setSaving(true)
    try {
      const updatedTeam = await addMembers(team.id, selected.map(id => ({
        user: id,
        member_type: assignments[id].memberType,
        position: assignments[id].position,
        player_number: assignments[id].playerNumber,
        player_photo: assignments[id].playerPhoto,
      })))
      // Render the server-persisted member/photo immediately. This deliberately
      // uses the API response rather than the local preview/blob URL, so the
      // same image is proven to have reached backend storage.
      setTeam(updatedTeam)
      if (updatedTeam.members) setMembers(updatedTeam.members)
      toast.success('Members added to the team.')
      // Drop the just-invited users from the local candidate list — if the
      // dialog is reopened without a full reload, they must never appear
      // as selectable again (they're now on this team).
      setCandidates(prev => prev.filter(c => !selected.includes(c.id)))
      setSelected([])
      setAssignments({})
      setAddOpen(false)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not add members.')
    } finally {
      setSaving(false)
      addSubmittingRef.current = false
    }
  }

  const handleRemove = async (memberId: number) => {
    if (!team) return
    if (!window.confirm('Remove this member from the team?')) return
    try {
      await removeMember(team.id, memberId)
      toast.success('Member removed.')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not remove member.')
    }
  }

  const handleInviteResponse = async (decision: 'accept' | 'decline') => {
    if (!team || !myPendingInvite) return
    setInviteResponseBusy(true)
    try {
      if (decision === 'accept') {
        await acceptTeamInvite(team.id, myPendingInvite.id)
        toast.success(`You joined "${team.name}"!`)
      } else {
        await declineTeamInvite(team.id, myPendingInvite.id)
        toast.success('Invite declined.')
      }
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not respond to the invite.')
    } finally {
      setInviteResponseBusy(false)
    }
  }

  const handleChallengeResponse = async (challengeId: number, decision: 'accept' | 'decline') => {
    if (decision === 'decline') {
      const ch = incomingChallenges.find(c => c.id === challengeId) ?? null
      setRejectTarget(ch)
      setRejectReason('')
      return
    }
    setChallengeBusyId(challengeId)
    try {
      const ch = incomingChallenges.find(c => c.id === challengeId)
      await acceptChallenge(challengeId)
      toast.success(ch && isLadderChallenge(ch)
        ? 'Challenge accepted — the match is scheduled.'
        : 'Challenge accepted — waiting for admin approval to schedule the match.')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not respond to the challenge.')
    } finally {
      setChallengeBusyId(null)
    }
  }

  const handleConfirmReject = async () => {
    if (!rejectTarget || (!rejectReason.trim() && !isLadderChallenge(rejectTarget))) return
    setChallengeBusyId(rejectTarget.id)
    try {
      await declineChallenge(rejectTarget.id, rejectReason.trim())
      toast.success(isLadderChallenge(rejectTarget)
        ? 'Challenge rejected. The challenger can send a new one later.'
        : 'Challenge rejected. The challenger can pick another umpire and resend.')
      setRejectTarget(null)
      setRejectReason('')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not reject the challenge.')
    } finally {
      setChallengeBusyId(null)
    }
  }

  const handleResend = async (challengeId: number) => {
    setResendBusyId(challengeId)
    try {
      await resendChallenge(challengeId)
      toast.success('Challenge resent with your team\'s current Umpire.')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not resend the challenge.')
    } finally {
      setResendBusyId(null)
    }
  }

  const handleWithdraw = async (challengeId: number) => {
    setChallengeBusyId(challengeId)
    try {
      await withdrawLadderChallenge(challengeId)
      toast.success('Challenge withdrawn.')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not withdraw the challenge.')
    } finally {
      setChallengeBusyId(null)
    }
  }

  // Human-readable stage + chip color for a challenge this team sent out.
  const outgoingChallengeStage = (ch: ChallengeRequestItem): { label: string; color: ReturnType<typeof statusColor> | ReturnType<typeof ladderChallengeStage>['color'] } => {
    // Cricket tournament challenges: Accept schedules the match at once; Reject / expiry / withdraw close it.
    if (isLadderChallenge(ch)) return ladderChallengeStage(ch, true)
    if (ch.status === 'approved') return { label: 'Match scheduled', color: 'success' }
    if (ch.status === 'rejected') return { label: 'Rejected by admin', color: 'error' }
    if (ch.opponent_status === 'declined') return { label: 'Umpire rejected — pick another', color: 'error' }
    if (ch.opponent_status === 'accepted') return { label: 'Accepted — awaiting admin approval', color: 'info' }
    return { label: `Waiting for ${ch.opponent_team_name} to respond`, color: 'warning' }
  }

  // Shows the single nominated umpire's name on a challenge card. Only
  // Team A's umpire is ever shown — there's no Team B umpire selection in
  // this flow.
  const renderUmpireLine = (ch: ChallengeRequestItem) => (
    ch.challenger_umpire_name ? (
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Umpire: {ch.challenger_umpire_name}</Typography>
    ) : null
  )

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
  if (!team || !event || !meta) {
    return (
      <Box className="v2l-cricket-page" sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
        <Container maxWidth="sm">
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: '0 12px 32px rgba(15,23,42,0.10)' }}>
            <CardContent sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Team not found</Typography>
              <Typography color="text.secondary" sx={{ mb: 3 }}>
                {loadError || `We couldn't load team #${teamId}.`}
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center' }}>
                <Button variant="outlined" onClick={() => load()}>Retry</Button>
                <Button variant="contained" onClick={() => navigate('/app/games/teams')}>All Teams</Button>
              </Stack>
            </CardContent>
          </Card>
        </Container>
      </Box>
    )
  }

  const progress = Math.min(100, Math.round((acceptedMembers.length / team.max_members) * 100))

  return (
    <Box className="v2l-cricket-page" sx={{ minHeight: '100%', width: '100%', bgcolor: '#eef4ff', py: 3 }}>
      <Container maxWidth="lg">
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`/app/games/${event.id}`)} sx={{ mb: 2, color: '#475569' }}>
          Back to {event.name}
        </Button>

        {event.event_type === 'Cricket' && (
          <Button variant="contained" onClick={() => navigate(`/app/games/${event.id}`)} sx={{ mb: 2, fontWeight: 700, bgcolor: '#155ce9' }}>Open the tournament ladder</Button>
        )}
        <Stack spacing={3}>
          <Card sx={{ borderRadius: 3, overflow: 'hidden' , border: '1px solid #e2e8f0', boxShadow: '0 12px 32px rgba(15, 23, 42, 0.10)' }}>
            <Box sx={{ background: `linear-gradient(135deg, ${meta.color}, #0f172a)`, color: 'white', p: { xs: 2.5, sm: 3.5 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }} spacing={2}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar src={team.logo_url ?? undefined} sx={{ width: 60, height: 60, bgcolor: 'rgba(255,255,255,0.18)', fontSize: 26 }}>{team.name.slice(0, 1)}</Avatar>
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Typography variant="h5" sx={{ fontWeight: 800 }}>{team.name}</Typography>
                      <RegistrationChip team={team} onDark />
                      {!isIncomplete(team) && team.challenge_status && (
                        (() => {
                          const csMeta = challengeStatusMeta(team.challenge_status)
                          return (
                            <Chip
                              size="small" label={team.challenge_status_label || csMeta.label}
                              sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: 'white', fontWeight: 700, border: '1px solid rgba(255,255,255,0.4)' }}
                            />
                          )
                        })()
                      )}
                      {devMode && <DevModeBadge />}
                    </Stack>
                    <Typography sx={{ color: 'rgba(255,255,255,0.85)' }}>{event.name} · Leader {team.team_leader_name}</Typography>
                    <Box sx={{ mt: 0.5 }}><TeamManagerSponsors team={team} onDark /></Box>
                  </Box>
                </Stack>
                {isLeader && (
                  <Stack direction="row" spacing={1}>
                    <Button variant="outlined" startIcon={<EditOutlinedIcon />} onClick={openEditDialog} sx={{ borderColor: 'rgba(255,255,255,0.6)', color: 'white', '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}>
                      Edit Team
                    </Button>
                    <Button variant="contained" startIcon={<PersonAddAlt1Icon />} disabled={isFull} onClick={openAddDialog} sx={{ bgcolor: 'white', color: meta.color, '&:hover': { bgcolor: '#f1f5f9' } }}>
                      Add Members
                    </Button>
                    <Tooltip title={canChallenge ? 'Pick an opponent and send a challenge' : isIncomplete(team)
                      ? 'Finish your registration (all 15 members) before challenging'
                      : 'Complete the squad before you can challenge another team'}>
                      <span>
                        <Button
                          variant="contained" startIcon={<SportsKabaddiIcon />} disabled={!canChallenge}
                          onClick={() => navigate(`/app/games/teams/${team.id}/challenge`)}
                          sx={{ bgcolor: '#fbbf24', color: '#1f2937', fontWeight: 800, '&:hover': { bgcolor: '#f59e0b' },
                            '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.18)', color: 'rgba(255,255,255,0.55)' } }}
                        >
                          Challenge Team
                        </Button>
                      </span>
                    </Tooltip>
                  </Stack>
                )}
              </Stack>

              <Box sx={{ mt: 2.5 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>Squad progress</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700 }}>
                    {acceptedPlayers.length}/{REQUIRED_PLAYERS} Players + {acceptedSubs.length}/{REQUIRED_SUBSTITUTES} Substitutes + {acceptedUmpires.length}/{REQUIRED_UMPIRES} Umpire + {acceptedMentors.length}/{REQUIRED_MENTORS} Mentor = {acceptedMembers.length}/{TOTAL_REQUIRED} Members
                    {pendingMembers.length > 0 ? ` (+${pendingMembers.length} pending)` : ''}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate" value={progress}
                  sx={{ height: 8, borderRadius: 5, bgcolor: 'rgba(255,255,255,0.2)', '& .MuiLinearProgress-bar': { bgcolor: isFull ? '#22c55e' : 'white', borderRadius: 5 } }}
                />
              </Box>
            </Box>
          </Card>

          <RegistrationBanner
            team={team} isLeader={isLeader}
            playersAdded={acceptedPlayers.length + pendingPlayers.length}
            subsAdded={acceptedSubs.length + pendingSubs.length}
            onAddMembers={openAddDialog}
            onRegistered={updated => setTeam(updated)}
          />

          {myPendingInvite && (
            <Card sx={{ borderRadius: 3, border: '1.5px solid #0ea5e955', boxShadow: '0 8px 20px rgba(14,165,233,0.10)' }}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                  <HourglassEmptyIcon sx={{ color: '#0ea5e9' }} />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>You're invited to this team</Typography>
                </Stack>
                <Typography color="text.secondary" sx={{ mb: 0.5 }}>
                  {team.team_leader_name} invited you to join "{team.name}" for {event.name}.
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 0.5 }}>
                  You have been selected as a {myInviteCombinedLabel} for this team.
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 1.5 }}>
                  Please join the team as a {myInviteCombinedLabel}.
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small" variant="contained" color="success" startIcon={<CheckCircleOutlineIcon />}
                    disabled={inviteResponseBusy} onClick={() => handleInviteResponse('accept')}
                  >
                    Accept Invite
                  </Button>
                  <Button
                    size="small" variant="outlined" color="error" startIcon={<HighlightOffIcon />}
                    disabled={inviteResponseBusy} onClick={() => handleInviteResponse('decline')}
                  >
                    Decline
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}

          {isLeader && !isIncomplete(team) && !canChallenge && (
            <Alert severity="info">
              {pendingMembers.length > 0
                ? `Waiting on ${pendingMembers.length} invite(s) to be accepted, and room for ${playerSlotsLeft} more Player(s), ${subSlotsLeft} more Substitute(s), ${umpireSlotsLeft} Umpire, and ${mentorSlotsLeft} Score Card Mentor, before you can challenge another team.`
                : `Add ${playerSlotsLeft} more Player(s), ${subSlotsLeft} more Substitute(s), ${umpireSlotsLeft} Umpire, and ${mentorSlotsLeft} Score Card Mentor (11 Players + 4 Substitutes + 1 Umpire + 1 Mentor = 17 Members) to unlock challenging another team.`}
            </Alert>
          )}

          {isLeader && incomingChallenges.length > 0 && (
            <Card sx={{ borderRadius: 3, border: '1.5px solid #f59e0b55', boxShadow: '0 8px 20px rgba(245,158,11,0.10)' }}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                  <SportsKabaddiIcon sx={{ color: '#f59e0b' }} />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Incoming Challenge{incomingChallenges.length > 1 ? 's' : ''} ({incomingChallenges.length})
                  </Typography>
                </Stack>
                <Stack spacing={1.5}>
                  {incomingChallenges.map(ch => (
                    <Box key={ch.id} sx={{ border: '1px solid #fde68a', bgcolor: '#fffbeb', borderRadius: 2, p: 1.75 }}>
                      <Typography sx={{ fontWeight: 700 }}>{ch.challenger_team_name} challenged {ch.opponent_team_name}</Typography>
                      {isLadderChallenge(ch) && (
                        <Typography variant="body2" color="text.secondary">
                          {ch.ladder_level_display || 'Tournament'} · rank #{ch.challenger_rank ?? '–'} vs #{ch.opponent_rank ?? '–'}
                        </Typography>
                      )}
                      {renderUmpireLine(ch)}
                      {ch.message && <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>"{ch.message}"</Typography>}
                      <Typography variant="caption" color="text.secondary">Requested {new Date(ch.request_time).toLocaleString()}</Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                        <Button
                          size="small" variant="contained" color="success" startIcon={<CheckCircleOutlineIcon />}
                          disabled={challengeBusyId === ch.id} onClick={() => handleChallengeResponse(ch.id, 'accept')}
                        >
                          Accept
                        </Button>
                        <Button
                          size="small" variant="outlined" color="error" startIcon={<HighlightOffIcon />}
                          disabled={challengeBusyId === ch.id} onClick={() => handleChallengeResponse(ch.id, 'decline')}
                        >
                          Reject
                        </Button>
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                        {isLadderChallenge(ch)
                          ? 'Accepting schedules the match straight away. You can add a reason if you reject.'
                          : 'Accepting confirms this umpire and sends the challenge to admin for final approval. Rejecting requires a reason.'}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          )}

          {isLeader && outgoingChallenges.length > 0 && (
            <Card sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                  <SportsKabaddiIcon sx={{ color: meta.color }} />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Your Challenge Request{outgoingChallenges.length > 1 ? 's' : ''} ({outgoingChallenges.length})
                  </Typography>
                </Stack>
                <Stack spacing={1.5}>
                  {outgoingChallenges.map(ch => {
                    const stage = outgoingChallengeStage(ch)
                    return (
                      <Box key={ch.id} sx={{ border: '1px solid #e2e8f0', bgcolor: '#f8fafc', borderRadius: 2, p: 1.75 }}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                          <Typography sx={{ fontWeight: 700 }}>vs {ch.opponent_team_name}</Typography>
                          <Chip size="small" label={stage.label} color={stage.color} />
                        </Stack>
                        {renderUmpireLine(ch)}
                        {ch.message && <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>"{ch.message}"</Typography>}
                        {isLadderChallenge(ch) && ch.closed_reason === 'declined' && ch.rejection_reason && (
                          <Alert severity="error" sx={{ mt: 1 }}>
                            "{ch.opponent_team_name}" rejected this challenge.<br />Reason: "{ch.rejection_reason}"
                          </Alert>
                        )}
                        {isLadderChallenge(ch) && ch.status === 'pending' && (
                          <Button size="small" variant="outlined" sx={{ mt: 1.5 }} disabled={challengeBusyId === ch.id}
                            onClick={() => handleWithdraw(ch.id)}>
                            {challengeBusyId === ch.id ? 'Withdrawing…' : 'Withdraw'}
                          </Button>
                        )}
                        {!isLadderChallenge(ch) && ch.opponent_status === 'declined' && ch.rejection_reason && (
                          <Alert severity="error" sx={{ mt: 1 }}>
                            "{ch.opponent_team_name}" rejected this umpire.<br />Reason: "{ch.rejection_reason}"
                          </Alert>
                        )}
                        {!isLadderChallenge(ch) && ch.status === 'pending' && ch.opponent_status === 'declined' && (
                          <Box sx={{ mt: 1.5 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
                              Replace your team's Umpire in the Squad list below (remove {ch.challenger_umpire_name || 'the current one'}, add + get acceptance on someone new), then resend.
                            </Typography>
                            <Button
                              size="small" variant="outlined" disabled={resendBusyId === ch.id}
                              onClick={() => handleResend(ch.id)}
                            >
                              {resendBusyId === ch.id ? 'Resending…' : 'Resend Challenge'}
                            </Button>
                          </Box>
                        )}
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Sent {new Date(ch.request_time).toLocaleString()}</Typography>
                      </Box>
                    )
                  })}
                </Stack>
              </CardContent>
            </Card>
          )}

          {(() => {
            const renderMemberRow = (m: TeamMemberItem) => {
              // Role always mirrors what was picked at add/invite time:
              // Player/Substitute carry the assigned playing position
              // (Batsman/Bowler/All-Rounder); Umpire/Score Card Mentor have
              // no separate position, so their Role label is just their
              // Member Type ("Umpire" → "Umpire", "Score Card Mentor" →
              // "Score Card Mentor"). Same derivation used in the
              // invitation message, so the two stay consistent.
              const roleLabel = m.position || m.member_type_display
              return (
              <ListItem
                key={m.id}
                sx={{ borderRadius: 2, mb: 0.5, bgcolor: m.status === 'pending' ? '#fffbeb' : undefined, '&:hover': { bgcolor: m.status === 'pending' ? '#fef3c7' : '#f8fafc' } }}
                secondaryAction={isLeader ? (
                  <Stack direction="row" spacing={0.5}>
                    {(m.member_type === 'player' || m.member_type === 'substitute') && (
                      <Tooltip title="Edit member">
                        <IconButton edge="end" onClick={() => openRoleEdit(m)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {m.user !== team.team_leader && (
                      <Tooltip title={m.status === 'pending' ? 'Cancel invite' : 'Remove from team'}>
                        <IconButton edge="end" color="error" onClick={() => handleRemove(m.id)}>
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                ) : undefined}
              >
                <ListItemAvatar><Avatar src={m.profile_photo_url || undefined} sx={{ bgcolor: m.status === 'pending' ? '#cbd5e1' : meta.color }}>{m.user_name?.slice(0, 1)}</Avatar></ListItemAvatar>
                <ListItemText
                  primary={
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Typography sx={{ fontWeight: 600 }}>{m.user_name}</Typography>
                      {m.user === team.team_leader && <Chip size="small" icon={<WorkspacePremiumIcon sx={{ fontSize: 14 }} />} label="Leader" color="primary" />}
                      {m.status === 'pending' ? (
                        <Chip size="small" icon={<HourglassEmptyIcon sx={{ fontSize: 14 }} />} label="Pending approval" sx={{ bgcolor: '#fef3c7', color: '#92400e', fontWeight: 700 }} />
                      ) : null}
                      {m.member_type_display && (
                        <Chip size="small" label={m.member_type_display} variant="outlined" sx={{ borderColor: meta.color, color: meta.color }} />
                      )}
                      {roleLabel && (
                        <Chip size="small" label={roleLabel} variant="outlined" sx={{ borderColor: meta.color, color: meta.color }} />
                      )}
                      {m.player_number && <Chip size="small" label={`#${m.player_number}`} variant="outlined" />}
                    </Stack>
                  }
                  secondary={m.user_email}
                />
              </ListItem>
              )
            }

            // Squad split into its own card per role — Players, Substitutes,
            // Umpire, Score Card Mentor — instead of one mixed list, so each
            // group (and its fill progress) is easy to scan at a glance.
            const groups: { key: string; title: string; required: number; chipBg: string; chipFg: string; members: TeamMemberItem[] }[] = [
              { key: 'player', title: 'Players', required: REQUIRED_PLAYERS, chipBg: '#dbeafe', chipFg: '#1e40af', members: members.filter(m => m.member_type === 'player') },
              { key: 'substitute', title: 'Substitutes', required: REQUIRED_SUBSTITUTES, chipBg: '#ede9fe', chipFg: '#5b21b6', members: members.filter(m => m.member_type === 'substitute') },
              { key: 'umpire', title: 'Umpire', required: REQUIRED_UMPIRES, chipBg: '#fef9c3', chipFg: '#854d0e', members: members.filter(m => m.member_type === 'umpire') },
              { key: 'mentor', title: 'Score Card Mentor', required: REQUIRED_MENTORS, chipBg: '#fce7f3', chipFg: '#9d174d', members: members.filter(m => m.member_type === 'mentor') },
            ]

            return groups.map(group => {
              const accepted = group.members.filter(m => m.status === 'accepted').length
              const pending = group.members.filter(m => m.status === 'pending').length
              return (
                <Card key={group.key} sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
                  <CardContent>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                      <Chip size="small" label={group.title} sx={{ bgcolor: group.chipBg, color: group.chipFg, fontWeight: 700 }} />
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{accepted}/{group.required}</Typography>
                      {pending > 0 && (
                        <Chip size="small" label={`${pending} pending`} sx={{ bgcolor: '#fef3c7', color: '#92400e', fontWeight: 700 }} />
                      )}
                    </Stack>
                    <List disablePadding>
                      {group.members.map(renderMemberRow)}
                      {group.members.length === 0 && (
                        <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No {group.title.toLowerCase()} added yet.</Typography>
                      )}
                    </List>
                  </CardContent>
                </Card>
              )
            })
          })()}

          {isFull && (
            <Card sx={{ borderRadius: 3, boxShadow: '0 8px 20px rgba(15,23,42,0.06)', border: '1px solid #e2e8f0' }}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                  <BarChartIcon sx={{ color: meta.color }} />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Squad Statistics</Typography>
                </Stack>
                <Grid container spacing={1.5}>
                  {Object.entries(team.position_breakdown || {}).map(([position, count]) => (
                    <Grid size={{ xs: 6, sm: 4, md: 3 }} key={position}>
                      <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 1.5, textAlign: 'center', bgcolor: position === 'Unassigned' ? '#fef2f2' : '#f8fafc' }}>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: position === 'Unassigned' ? '#dc2626' : meta.color }}>
                          {String(count).padStart(2, '0')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">{position}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          )}
        </Stack>

        <Dialog className="v2l-cricket-dialog" open={!!rejectTarget} onClose={() => setRejectTarget(null)} fullWidth maxWidth="xs">
          <DialogTitle sx={{ fontWeight: 700 }}>Reject Challenge{rejectTarget ? ` from ${rejectTarget.challenger_team_name}` : ''}</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              {rejectTarget && isLadderChallenge(rejectTarget)
                ? `A reason is optional — it will be shown to ${rejectTarget.challenger_team_name}.`
                : `A rejection reason is required — it will be shown to ${rejectTarget?.challenger_team_name}.`}
            </Typography>
            <TextField
              autoFocus fullWidth multiline minRows={2} placeholder="e.g. Umpire not available."
              value={rejectReason} onChange={e => setRejectReason(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button
              variant="contained" color="error" disabled={(!rejectReason.trim() && !(rejectTarget && isLadderChallenge(rejectTarget))) || challengeBusyId === rejectTarget?.id}
              onClick={handleConfirmReject}
            >
              {challengeBusyId === rejectTarget?.id ? 'Rejecting…' : 'Reject Challenge'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog className="v2l-cricket-dialog" open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle sx={{ fontWeight: 700 }}>
            Add Members ({selected.length}/{slotsLeft} slots available)
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              {playerSlotsLeft} Player slot(s) and {subSlotsLeft} Substitute slot(s) left. Pick a squad slot and role for each member you add.
            </Typography>
            <TextField
              fullWidth size="small" placeholder="Search by name, email or phone…" sx={{ mb: 2 }}
              value={query} onChange={e => setQuery(e.target.value)}
            />
            {candidatesLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={24} /></Box>
            ) : filteredCandidates.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                No eligible members found. Users already committed to another event on the same date won't appear here.
              </Typography>
            ) : (
              <List sx={{ maxHeight: 420, overflowY: 'auto' }}>
                {filteredCandidates.map(c => {
                  const isSelected = selected.includes(c.id)
                  const assignment = assignments[c.id]
                  return (
                    <Box key={c.id} sx={{ borderRadius: 2, mb: 0.5, border: isSelected ? '1px solid #cbd5e1' : '1px solid transparent' }}>
                      <ListItem
                        onClick={() => {
                          if (!isSelected && selected.length >= slotsLeft) {
                            toast.error('No open slots left on this team.')
                            return
                          }
                          toggleSelect(c.id)
                        }}
                        sx={{ cursor: 'pointer', borderRadius: 2, '&:hover': { bgcolor: '#f8fafc' } }}
                      >
                        <Checkbox edge="start" checked={isSelected} tabIndex={-1} disableRipple />
                        <ListItemAvatar><Avatar src={c.profile_photo || undefined}>{(c.full_name || '?').slice(0, 1)}</Avatar></ListItemAvatar>
                        <ListItemText primary={c.full_name || 'Unnamed user'} secondary={`${c.mobile ?? ''} ${c.area_name ? '· ' + c.area_name : ''}`} />
                      </ListItem>
                      {isSelected && (
                        <Stack spacing={1.5} sx={{ px: 2, pb: 1.5 }}>
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                          <TextField
                            select size="small" label="Squad Slot" fullWidth
                            value={assignment?.memberType ?? 'player'}
                            onChange={e => updateAssignment(c.id, { memberType: e.target.value as 'player' | 'substitute' | 'umpire' | 'mentor' })}
                          >
                            <MenuItem value="player" disabled={assignment?.memberType !== 'player' && selectedPlayerCount >= playerSlotsLeft}>Player</MenuItem>
                            <MenuItem value="substitute" disabled={assignment?.memberType !== 'substitute' && selectedSubCount >= subSlotsLeft}>Substitute</MenuItem>
                            <MenuItem value="umpire" disabled={assignment?.memberType !== 'umpire' && selectedUmpireCount >= umpireSlotsLeft}>Umpire</MenuItem>
                            <MenuItem value="mentor" disabled={assignment?.memberType !== 'mentor' && selectedMentorCount >= mentorSlotsLeft}>Score Card Mentor</MenuItem>
                          </TextField>
                          {(assignment?.memberType === 'player' || assignment?.memberType === 'substitute' || !assignment?.memberType) && (
                            <TextField
                              select size="small" label="Role" fullWidth required
                              value={assignment?.position ?? ''}
                              onChange={e => updateAssignment(c.id, { position: e.target.value })}
                            >
                              {TEAM_ROLE_OPTIONS.map(role => <MenuItem key={role} value={role}>{role}</MenuItem>)}
                            </TextField>
                          )}
                          </Stack>
                          {(assignment?.memberType === 'player' || assignment?.memberType === 'substitute' || !assignment?.memberType) && (
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' } }}>
                              <Avatar
                                src={assignment?.playerPhoto ? URL.createObjectURL(assignment.playerPhoto) : undefined}
                                sx={{ width: 64, height: 64, bgcolor: '#e2e8f0', color: '#475569', fontWeight: 800 }}
                              >{(c.full_name || '?').slice(0, 1)}</Avatar>
                              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                                <Button variant="outlined" component="label" size="small" sx={{ whiteSpace: 'nowrap' }}>
                                  {assignment?.playerPhoto ? 'Change Photo' : 'Upload Photo'}
                                  <input hidden accept={PLAYER_PHOTO_ACCEPT} type="file" onChange={e => selectNewPlayerPhoto(c.id, e.target.files?.[0] || null)} />
                                </Button>
                                {assignment?.playerPhoto && (
                                  <Button size="small" color="error" variant="text" onClick={() => updateAssignment(c.id, { playerPhoto: null })}>Remove Photo</Button>
                                )}
                                <Typography variant="caption" color="text.secondary" sx={{ width: '100%' }}>JPG, JPEG or PNG · default avatar if omitted</Typography>
                              </Stack>
                              <TextField
                                size="small" label="Player Number (optional)" fullWidth
                                value={assignment?.playerNumber ?? ''}
                                onChange={e => updateAssignment(c.id, { playerNumber: e.target.value })}
                                slotProps={{ htmlInput: { maxLength: 20 } }}
                              />
                            </Stack>
                          )}
                        </Stack>
                      )}
                    </Box>
                  )
                })}
              </List>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" disabled={!canSubmitAdd || saving} onClick={handleAddMembers}>
              {saving ? 'Adding…' : `Add ${selected.length || ''} Member${selected.length === 1 ? '' : 's'}`}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit Team — leader-only. Team name, description, contact, email,
            logo. Squad membership is managed via Add Members / role-edit /
            remove, not here. */}
        <Dialog className="v2l-cricket-dialog" open={editOpen} onClose={() => !editSaving && setEditOpen(false)} fullWidth maxWidth="xs">
          <DialogTitle sx={{ fontWeight: 700 }}>Edit Team</DialogTitle>
          <DialogContent>
            {editError && <Alert severity="error" sx={{ mb: 2 }}>{editError}</Alert>}
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Avatar src={editLogo ? URL.createObjectURL(editLogo) : (team?.logo_url ?? undefined)} sx={{ width: 56, height: 56, bgcolor: meta.color }}>
                  {editForm.name.slice(0, 1) || 'T'}
                </Avatar>
                <Button variant="outlined" component="label" size="small">
                  {editLogo ? editLogo.name : 'Change Logo'}
                  <input hidden type="file" accept="image/*" onChange={e => setEditLogo(e.target.files?.[0] ?? null)} />
                </Button>
              </Stack>
              <TextField label="Team Name" required fullWidth value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              <TextField label="Team Description" multiline minRows={2} fullWidth value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              <TextField
                label="Contact Number" fullWidth value={editForm.contact_number}
                onChange={e => setEditForm(f => ({ ...f, contact_number: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                inputMode="numeric" helperText="10-digit Indian mobile number"
              />
              <TextField label="Email" type="email" fullWidth value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />

              <Box>
                <Typography sx={{ fontWeight: 800 }}>Team Manager <Typography component="span" variant="caption" color="text.secondary">(optional)</Typography></Typography>
                <Typography variant="caption" color="text.secondary">Leave blank to use the Team Leader as the Team Manager.</Typography>
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  <TextField label="Manager Name" size="small" fullWidth value={editForm.manager_name} onChange={e => setEditForm(f => ({ ...f, manager_name: e.target.value }))} />
                  {editForm.manager_name.trim() && (
                    <>
                      <TextField label="Manager Mobile (optional)" size="small" fullWidth inputMode="numeric" value={editForm.manager_mobile}
                        onChange={e => setEditForm(f => ({ ...f, manager_mobile: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
                      <TextField label="Manager Email (optional)" size="small" type="email" fullWidth value={editForm.manager_email} onChange={e => setEditForm(f => ({ ...f, manager_email: e.target.value }))} />
                    </>
                  )}
                </Stack>
              </Box>

              <Box>
                <Typography sx={{ fontWeight: 800 }}>Sponsors <Typography component="span" variant="caption" color="text.secondary">(optional)</Typography></Typography>
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  {editSponsors.map((sp, i) => (
                    <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <TextField label={`Sponsor ${i + 1}`} size="small" fullWidth value={sp.name}
                        onChange={e => setEditSponsors(list => list.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x))} />
                      <Button size="small" color="error" onClick={() => setEditSponsors(list => list.filter((_, idx) => idx !== i))}>Remove</Button>
                    </Stack>
                  ))}
                  <Button size="small" variant="outlined" sx={{ alignSelf: 'flex-start' }} onClick={() => setEditSponsors(list => [...list, { name: '' }])}>+ Add Sponsor</Button>
                </Stack>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setEditOpen(false)} disabled={editSaving}>Cancel</Button>
            <Button variant="contained" disabled={editSaving || !editForm.name.trim()} onClick={handleSaveTeam}>
              {editSaving ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit the existing Player/Substitute profile used by Live Score. */}
        <Dialog className="v2l-cricket-dialog" open={!!roleEditTarget} onClose={() => !roleEditSaving && setRoleEditTarget(null)} fullWidth maxWidth="xs">
          <DialogTitle sx={{ fontWeight: 700 }}>Edit Member{roleEditTarget ? ` — ${roleEditTarget.user_name}` : ''}</DialogTitle>
          <DialogContent>
            {roleEditTarget && (
              <Stack spacing={2.25} sx={{ mt: 1 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Avatar
                    src={memberEditPhoto
                      ? URL.createObjectURL(memberEditPhoto)
                      : (!memberEditRemovePhoto ? (roleEditTarget.profile_photo_url || undefined) : undefined)}
                    sx={{ width: 76, height: 76, bgcolor: '#e2e8f0', color: '#475569', fontWeight: 800 }}
                  >
                    {roleEditTarget.user_name?.slice(0, 1)}
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 800 }}>{roleEditTarget.user_name}</Typography>
                    <Typography variant="caption" color="text.secondary">Player Photo · JPG/JPEG/PNG</Typography>
                    <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
                      <Button variant="outlined" component="label" size="small">
                        {(memberEditPhoto || (!memberEditRemovePhoto && roleEditTarget.profile_photo_url)) ? 'Change Photo' : 'Upload Photo'}
                        <input hidden type="file" accept={PLAYER_PHOTO_ACCEPT} onChange={e => selectMemberPhoto(e.target.files?.[0] || null)} />
                      </Button>
                      {(memberEditPhoto || (!memberEditRemovePhoto && roleEditTarget.profile_photo_url)) && (
                        <Button
                          size="small" color="error"
                          onClick={() => { setMemberEditPhoto(null); setMemberEditRemovePhoto(true) }}
                        >
                          Remove Photo
                        </Button>
                      )}
                    </Stack>
                  </Box>
                </Stack>
                <TextField
                  select label="Role" fullWidth value={roleEditValue} onChange={e => setRoleEditValue(e.target.value)}
                >
                  {TEAM_ROLE_OPTIONS.map(opt => <MenuItem key={opt} value={opt}>{opt}</MenuItem>)}
                </TextField>
                <TextField
                  label="Player Number (optional)" fullWidth value={memberEditNumber}
                  onChange={e => setMemberEditNumber(e.target.value)} slotProps={{ htmlInput: { maxLength: 20 } }}
                />
              </Stack>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setRoleEditTarget(null)} disabled={roleEditSaving}>Cancel</Button>
            <Button variant="contained" disabled={roleEditSaving || !roleEditValue} onClick={handleSaveRole}>
              {roleEditSaving ? 'Saving…' : 'Save Member'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  )
}
