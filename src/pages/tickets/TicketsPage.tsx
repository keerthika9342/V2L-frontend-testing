import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ticketsApi, ticketUserApi, progressApi } from '../../api/tickets'
import { servicesApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { Button as AppButton } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { PageBackButton } from '../../components/ui/PageBackButton'
import type { Ticket } from '../../types'
import { InputAdornment } from '@mui/material'
import {
  Avatar,
  Box,
  Button as MuiButton,
  Chip,
  FormControl,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select as MuiSelect,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import AssignmentTurnedInRoundedIcon from '@mui/icons-material/AssignmentTurnedInRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded'
import ConfirmationNumberRoundedIcon from '@mui/icons-material/ConfirmationNumberRounded'
import DescriptionRoundedIcon from '@mui/icons-material/DescriptionRounded'
import FilterAltRoundedIcon from '@mui/icons-material/FilterAltRounded'
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded'
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded'
import MiscellaneousServicesRoundedIcon from '@mui/icons-material/MiscellaneousServicesRounded'
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded'
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import ArticleRoundedIcon from '@mui/icons-material/ArticleRounded'
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded'
import SendRoundedIcon from '@mui/icons-material/SendRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'

const getRaisedById = (raised_by: Ticket['raised_by']): number =>
  typeof raised_by === 'object' && raised_by !== null ? (raised_by as any).id : raised_by as number

const getAssignedMemberId = (assigned_member: Ticket['assigned_member']): number | null => {
  if (!assigned_member) return null
  return typeof assigned_member === 'object' ? (assigned_member as any).id : assigned_member as number
}

type TabType = 'all' | 'mine'


const C = {
  navy: '#1a2234',
  blue: '#2563eb',
  sky: '#0ea5e9',
  text1: '#334155',
  text2: '#475569',
  text3: '#64748b',
  text4: '#94a3b8',
  border: '#e2e8f0',
  surface: '#f8fafc',
  green: '#269950',
}

const STATUS: Record<string, { color: string; bg: string; accent: string; label: string }> = {
  pending_leader: { color: '#92400e', bg: '#fffbeb', accent: '#f59e0b', label: 'Pending Leader' },
  pending_member: { color: '#075985', bg: '#e0f2fe', accent: C.sky, label: 'Pending Member' },
  in_progress: { color: '#6b21a8', bg: '#f3e8ff', accent: '#9333ea', label: 'In Progress' },
  pending_approval: { color: '#92400e', bg: '#fffbeb', accent: '#f59e0b', label: 'Pending Approval' },
  resolved: { color: '#14532d', bg: '#dcfce7', accent: '#16a34a', label: 'Resolved' },
  rejected: { color: '#7f1d1d', bg: '#fee2e2', accent: '#dc2626', label: 'Rejected' },
  withdrawn: { color: '#334155', bg: '#f1f5f9', accent: '#64748b', label: 'Withdrawn' },
}

const getStatus = (status: string) =>
  STATUS[status] ?? { color: C.text3, bg: C.surface, accent: C.text4, label: status }

const TicketStatusChip: React.FC<{ status: string; label: React.ReactNode }> = ({ status, label }) => {
  const config = getStatus(status)
  return (
    <Chip
      size="small"
      label={label}
      icon={<span style={{ width: 7, height: 7, borderRadius: '50%', background: config.accent }} />}
      sx={{
        height: 26,
        bgcolor: config.bg,
        color: config.color,
        fontWeight: 700,
        fontSize: '0.7rem',
        border: `1px solid ${config.accent}25`,
        '& .MuiChip-icon': { ml: 1, mr: -0.25 },
        '& .MuiChip-label': { px: 1 },
      }}
    />
  )
}

export const TicketsPage: React.FC = () => {
  const { t } = useTranslation()
  const user = useAuthStore(s => s.user)
  const qc = useQueryClient()

  const isLeader = user?.role === 'leader'
  const isMember = user?.role === 'member'
  const isBeneficiary = user?.role === 'beneficiary'

  // Beneficiaries only see their own tickets — no "all tickets" tab
  const [activeTab, setActiveTab] = useState<TabType>(isBeneficiary ? 'mine' : 'all')
  const [statusFilter, setStatusFilter] = useState('')
  const [scopeFilter, setScopeFilter] = useState<'' | 'general' | 'self'>('')
  const [createModal, setCreateModal] = useState(false)
  const [detailTicketId, setDetailTicketId] = useState<number | null>(null)
  const [rateModal, setRateModal] = useState<Ticket | null>(null)
  const [rejectModal, setRejectModal] = useState<Ticket | null>(null)
  const [memberReqModal, setMemberReqModal] = useState<Ticket | null>(null)
  const [resolveModal, setResolveModal] = useState<Ticket | null>(null)
  const [form, setForm] = useState<Record<string, any>>({})
  const [rating, setRating] = useState(0)
  const [ratingComment, setRatingComment] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [memberRequests, setMemberRequests] = useState<any[]>([])
  const [resolutionNote, setResolutionNote] = useState('')
  const [resolutionFile, setResolutionFile] = useState<File | null>(null)
  const [resolutionFileUploading, setResolutionFileUploading] = useState(false)
  const [proofFileUploading, setProofFileUploading] = useState(false)
  const [requestedTicketIds, setRequestedTicketIds] = useState<Set<number>>(new Set())
  const [progressNote, setProgressNote] = useState('')
  const [progressFile, setProgressFile] = useState<File | null>(null)
  const [postingProgress, setPostingProgress] = useState(false)

  // ── Queries ───────────────────────────────────────────────────────────────

  // ALL tickets in area (for members/leaders to see and act on)
  const { data: allData, isLoading: allLoading } = useQuery({
    queryKey: ['tickets-all', statusFilter, scopeFilter],
    queryFn: () => ticketsApi.list({
      ...(statusFilter && { status: statusFilter }),
      ...(scopeFilter && { raised_for: scopeFilter }),
    }).then(r => r.data),
    enabled: activeTab === 'all',
  })

  // MY tickets — only tickets I raised
  const { data: mineData, isLoading: mineLoading } = useQuery({
    queryKey: ['tickets-mine', statusFilter, scopeFilter],
    queryFn: () => ticketsApi.list({
      ...(statusFilter && { status: statusFilter }),
      ...(scopeFilter && { raised_for: scopeFilter }),
      raised_by: user?.id,
    }).then(r => r.data),
    enabled: activeTab === 'mine' || isBeneficiary,
  })

  // Full detail for modal
  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['ticket-detail', detailTicketId],
    queryFn: () => ticketsApi.detail(detailTicketId!).then(r => r.data),
    enabled: detailTicketId !== null,
  })

  const { data: servicesData } = useQuery({
    queryKey: ['services-active'],
    queryFn: () => servicesApi.getServices().then(r => r.data),
  })

  const tickets: Ticket[] = activeTab === 'mine'
    ? (mineData?.results ?? [])
    : (allData?.results ?? [])

  const services = servicesData?.results ?? servicesData ?? []
  const isLoading = activeTab === 'mine' ? mineLoading : allLoading

  // ── Mutations ─────────────────────────────────────────────────────────────

  const createMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      if (form.title) fd.append('title', form.title)
      if (form.description) fd.append('description', form.description)
      if (form.service) fd.append('service', String(form.service))
      fd.append('raised_for', form.raised_for ?? 'self')
      if (form.proof?.[0]) fd.append('proof', form.proof[0])
      return ticketsApi.create(fd)
    },
    onSuccess: () => {
      toast.success('Ticket submitted. Waiting for leader review.')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
      qc.invalidateQueries({ queryKey: ['tickets-mine'] })
      setCreateModal(false)
      setForm({})
      setProofFileUploading(false)
      setActiveTab('mine')
    },
    onError: (e: any) => {
      const errs = e.response?.data
      if (typeof errs === 'object') Object.entries(errs).forEach(([k, v]) => toast.error(`${k}: ${v}`))
      else toast.error('Failed to create ticket')
    },
  })



  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => ticketsApi.reject(id, reason),
    onSuccess: () => {
      toast.success('Ticket rejected')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
      qc.invalidateQueries({ queryKey: ['tickets-mine'] })
      setRejectModal(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  // Member requests to resolve a ticket (Self tickets only)
  const requestMutation = useMutation({
    mutationFn: (ticketId: number) => ticketUserApi.requestTicket(ticketId),
    onSuccess: (_, ticketId) => {
      toast.success('Request sent! The ticket owner will select who resolves it.')
      setRequestedTicketIds(prev => new Set(prev).add(ticketId))
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Already requested'),
  })

  // Member claims a General ticket directly — no request/select round-trip
  const claimMutation = useMutation({
    mutationFn: (ticketId: number) => ticketUserApi.claimTicket(ticketId),
    onSuccess: () => {
      toast.success('Ticket claimed! Timer started.')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Someone already claimed this ticket'),
  })

  // Instant, no-approval withdraw for General tickets — goes straight back to the open pool
  const withdrawGeneralMutation = useMutation({
    mutationFn: (ticketId: number) => ticketUserApi.withdrawGeneral(ticketId),
    onSuccess: () => {
      toast.success('Withdrawn. The ticket is open for anyone else to claim.')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
      qc.invalidateQueries({ queryKey: ['tickets-mine'] })
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error withdrawing'),
  })

  // Member submits resolution proof
  const resolveMutation = useMutation({
    mutationFn: ({ id }: { id: number }) => {
      const fd = new FormData()
      fd.append('resolution_note', resolutionNote)
      if (resolutionFile) fd.append('resolution_proof', resolutionFile)
      return ticketUserApi.submitResolution(id, fd)
    },
    onSuccess: () => {
      toast.success('Resolution submitted! The ticket owner will review and approve.')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
      qc.invalidateQueries({ queryKey: ['tickets-mine'] })
      setResolveModal(null)
      setResolutionNote('')
      setResolutionFile(null)
      setResolutionFileUploading(false)
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  // Ticket owner approves resolution + rates
  const rateMutation = useMutation({
    mutationFn: ({ id, rating, comment }: { id: number; rating: number; comment: string }) =>
      ticketsApi.approveResolution(id, { rating, rating_comment: comment }),
    onSuccess: () => {
      toast.success('Ticket closed! Rating submitted.')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
      qc.invalidateQueries({ queryKey: ['tickets-mine'] })
      setRateModal(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  // Ticket owner selects which member will resolve
  const selectMemberMutation = useMutation({
    mutationFn: ({ ticketId, reqId }: { ticketId: number; reqId: number }) =>
      ticketsApi.selectMember(ticketId, reqId),
    onSuccess: () => {
      toast.success('Member assigned! Timer started.')
      qc.invalidateQueries({ queryKey: ['tickets-all'] })
      qc.invalidateQueries({ queryKey: ['tickets-mine'] })
      setMemberReqModal(null)
    },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Error'),
  })

  // ── Helpers ───────────────────────────────────────────────────────────────

  const openMemberRequests = async (ticket: Ticket) => {
    try {
      const res = await ticketsApi.getMemberRequests(ticket.id)
      const list = res.data?.results ?? res.data ?? []
      list.sort((a: any, b: any) => (b.member?.star_count ?? 0) - (a.member?.star_count ?? 0))
      setMemberRequests(list)
      setMemberReqModal(ticket)
    } catch {
      toast.error('Could not load member requests')
    }
  }

  const statusOptions = [
    'pending_leader', 'pending_member', 'in_progress',
    'pending_approval', 'resolved', 'rejected', 'withdrawn',
  ].map(s => ({ value: s, label: t(`tickets.${s}`) }))

  // ── Render ────────────────────────────────────────────────────────────────
  const activeCount = tickets.filter(ticket =>
    !['resolved', 'rejected', 'withdrawn'].includes(ticket.status)
  ).length
  const resolvedCount = tickets.filter(ticket => ticket.status === 'resolved').length
  const overdueCount = tickets.filter(ticket => ticket.is_overdue).length

  return (
    <Box>
      {/* Dashboard-style page hero */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          overflow: 'hidden',
          borderRadius: 3,
          border: `1px solid ${C.border}`,
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            px: { xs: 2.25, sm: 3.5, md: 4 },
            py: { xs: 2.5, sm: 3.25 },

            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            gap: { xs: 2.25, sm: 3 },

            borderRadius: 3,
            border: '1px solid #bbf7d0',

            background: `
              linear-gradient(
                120deg,
                #ecfdf5 0%,
                #f0fdf4 48%,
                #ffffff 100%
              )
            `,

            boxShadow: '0 10px 30px rgba(15, 118, 110, 0.10)',
          }}
        >
          {/* Decorative background */}
          <Box
            sx={{
              position: 'absolute',
              top: -65,
              right: -35,
              width: 190,
              height: 190,
              borderRadius: '50%',
              bgcolor: 'rgba(16,185,129,0.10)',
              pointerEvents: 'none',
            }}
          />

          <Box
            sx={{
              position: 'absolute',
              bottom: -65,
              right: { xs: 70, sm: 180 },
              width: 140,
              height: 140,
              borderRadius: '50%',
              bgcolor: 'rgba(45,212,191,0.10)',
              pointerEvents: 'none',
            }}
          />

          <Box
            sx={{
              position: 'absolute',
              top: 20,
              right: { xs: 35, sm: 260 },
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '8px solid rgba(16,185,129,0.07)',
              pointerEvents: 'none',
            }}
          />

          {/* Left section */}
          <Box
            sx={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 1.5, sm: 2 },
              minWidth: 0,
            }}
          >
            <Avatar
              sx={{
                width: { xs: 48, sm: 56 },
                height: { xs: 48, sm: 56 },

                background: 'linear-gradient(145deg, #059669, #0f766e)',
                color: '#ffffff',

                border: '3px solid rgba(255,255,255,0.90)',
                boxShadow: '0 8px 22px rgba(5,150,105,0.20)',
                flexShrink: 0,
              }}
            >
              <ConfirmationNumberRoundedIcon
                sx={{
                  fontSize: { xs: 24, sm: 28 },
                }}
              />
            </Avatar>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  color: '#047857',
                  fontSize: { xs: '0.64rem', sm: '0.7rem' },
                  fontWeight: 800,
                  letterSpacing: 1.3,
                  textTransform: 'uppercase',
                  mb: 0.35,
                }}
              >
                Service support centre
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PageBackButton to="/app/dashboard" />
                <Typography
                  sx={{
                    color: '#1e293b',
                    fontWeight: 800,
                    fontSize: {
                      xs: '1.25rem',
                      sm: '1.5rem',
                    },
                    lineHeight: 1.2,
                  }}
                >
                  {t('tickets.title')}
                </Typography>
              </Box>

              <Typography
                sx={{
                  color: '#64748b',
                  fontSize: {
                    xs: '0.76rem',
                    sm: '0.84rem',
                  },
                  lineHeight: 1.55,
                  mt: 0.55,
                  maxWidth: 560,
                }}
              >
                Raise, track and complete service requests from one place.
              </Typography>
            </Box>
          </Box>

          {/* Raise ticket button */}
          <MuiButton
            onClick={() => { setForm({ raised_for: 'self' }); setCreateModal(true) }}
            startIcon={<AddRoundedIcon />}
            sx={{
              position: 'relative',
              zIndex: 1,

              alignSelf: {
                xs: 'stretch',
                sm: 'center',
              },

              minHeight: 44,
              px: 2.5,
              py: 1.05,
              borderRadius: 2,

              background: 'linear-gradient(135deg, #059669, #0f766e)',
              color: '#ffffff',

              fontSize: '0.84rem',
              fontWeight: 800,
              textTransform: 'none',
              whiteSpace: 'nowrap',

              border: '1px solid rgba(5,150,105,0.30)',
              boxShadow: '0 8px 22px rgba(5,150,105,0.22)',

              transition: 'all 0.2s ease',

              '&:hover': {
                background: 'linear-gradient(135deg, #047857, #115e59)',
                transform: 'translateY(-1px)',
                boxShadow: '0 12px 28px rgba(5,150,105,0.28)',
              },

              '&:active': {
                transform: 'translateY(0)',
              },
            }}
          >
            {t('tickets.raise')}
          </MuiButton>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            bgcolor: '#fff',
          }}
        >
          {[
            { label: 'Visible Tickets', value: tickets.length, icon: <ConfirmationNumberRoundedIcon sx={{ fontSize: 18, color: C.sky }} />, bg: '#e0f2fe' },
            { label: 'Active', value: activeCount, icon: <PendingActionsRoundedIcon sx={{ fontSize: 18, color: '#9333ea' }} />, bg: '#f3e8ff' },
            { label: 'Resolved', value: resolvedCount, icon: <AssignmentTurnedInRoundedIcon sx={{ fontSize: 18, color: '#16a34a' }} />, bg: '#dcfce7' },
            { label: 'Overdue', value: overdueCount, icon: <WarningAmberRoundedIcon sx={{ fontSize: 18, color: '#dc2626' }} />, bg: '#fee2e2' },
          ].map((stat, index) => (
            <Box
              key={stat.label}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 1.25, sm: 1.5 },
                px: { xs: 1.5, sm: 2.5 },
                py: { xs: 1.4, sm: 1.8 },
                borderTop: `1px solid ${C.border}`,
                borderRight: {
                  xs: index % 2 === 0 ? `1px solid ${C.border}` : 'none',
                  md: index < 3 ? `1px solid ${C.border}` : 'none',
                },
              }}
            >
              <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: stat.bg, display: 'flex', flexShrink: 0 }}>
                {stat.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: { xs: '0.58rem', sm: '0.66rem' }, fontWeight: 800, color: C.text4, textTransform: 'uppercase', letterSpacing: 0.75 }}>
                  {stat.label}
                </Typography>
                <Typography sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, fontWeight: 800, color: C.text1, lineHeight: 1.1 }}>
                  {isLoading ? '—' : stat.value}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Responsive tabs and status filter */}
      <Paper
        elevation={0}
        sx={{
          mb: 2.5,
          p: { xs: 1.25, sm: 1.5 },
          borderRadius: 2.5,
          border: `1px solid ${C.border}`,
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        {!isBeneficiary ? (
          <Box sx={{ p: 0.5, bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: 2, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.5, width: { xs: '100%', md: 'auto' } }}>
            <MuiButton
              onClick={() => setActiveTab('all')}
              startIcon={<ViewListRoundedIcon sx={{ fontSize: 18 }} />}
              sx={{
                minWidth: { md: 145 },
                borderRadius: 1.5,
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.82rem',
                color: activeTab === 'all' ? C.blue : C.text3,
                bgcolor: activeTab === 'all' ? '#fff' : 'transparent',
                boxShadow: activeTab === 'all' ? '0 2px 8px rgba(15,23,42,.08)' : 'none',
                '&:hover': { bgcolor: activeTab === 'all' ? '#fff' : '#eef2ff' },
              }}
            >
              All Tickets
            </MuiButton>
            <MuiButton
              onClick={() => setActiveTab('mine')}
              startIcon={<PersonRoundedIcon sx={{ fontSize: 18 }} />}
              sx={{
                minWidth: { md: 145 },
                borderRadius: 1.5,
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.82rem',
                color: activeTab === 'mine' ? C.blue : C.text3,
                bgcolor: activeTab === 'mine' ? '#fff' : 'transparent',
                boxShadow: activeTab === 'mine' ? '0 2px 8px rgba(15,23,42,.08)' : 'none',
                '&:hover': { bgcolor: activeTab === 'mine' ? '#fff' : '#eef2ff' },
              }}
            >
              My Tickets
            </MuiButton>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 0.75 }}>
            <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: '#eff6ff', color: C.blue, display: 'grid', placeItems: 'center' }}>
              <PersonRoundedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Box>
              <Typography sx={{ color: C.text1, fontSize: '0.82rem', fontWeight: 800 }}>My Tickets</Typography>
              <Typography sx={{ color: C.text4, fontSize: '0.72rem' }}>Tickets you have raised</Typography>
            </Box>
          </Box>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: { xs: '100%', md: 286 } }}>
          <Box sx={{ width: 38, height: 38, borderRadius: 1.75, bgcolor: '#eff6ff', color: C.blue, display: { xs: 'none', sm: 'grid' }, placeItems: 'center', flexShrink: 0 }}>
            <FilterAltRoundedIcon sx={{ fontSize: 19 }} />
          </Box>

          <FormControl fullWidth size="small">
            <InputLabel
              id="ticket-status-filter-label"
              shrink
              sx={{
                color: C.text4,
                fontSize: '0.78rem',
                fontWeight: 700,
                '&.Mui-focused': { color: C.blue },
              }}
            >
              Filter status
            </InputLabel>
            <MuiSelect
              labelId="ticket-status-filter-label"
              value={statusFilter}
              label="Filter status"
              displayEmpty
              onChange={e => setStatusFilter(e.target.value as string)}
              renderValue={selected => {
                if (!selected) {
                  return (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: C.sky }} />
                      <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: C.text2 }}>
                        All Statuses
                      </Typography>
                    </Box>
                  )
                }
                const selectedStatus = getStatus(selected as string)
                return (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: selectedStatus.accent }} />
                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: selectedStatus.color }}>
                      {t(`tickets.${selected}`, selectedStatus.label)}
                    </Typography>
                  </Box>
                )
              }}
              MenuProps={{
                slotProps: {
                  paper:{
                    sx: {
                      mt: 1,
                      maxHeight: 330,
                      borderRadius: 2.5,
                      border: `1px solid ${C.border}`,
                      boxShadow: '0 16px 40px rgba(15,23,42,.14)',
                      '& .MuiMenuItem-root': {
                        minHeight: 42,
                        mx: 0.75,
                        my: 0.35,
                        borderRadius: 1.5,
                        fontSize: '0.82rem',
                        fontWeight: 650,
                      },
                    },
                  },
                },
              }}
              sx={{
                height: 46,
                borderRadius: 2,
                bgcolor: '#fff',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: C.border },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#93c5fd' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: C.blue, borderWidth: 1.5 },
                '& .MuiSelect-select': { display: 'flex', alignItems: 'center', py: 1.2 },
              }}
            >
              <MenuItem value="">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: C.sky }} />
                  <Box>
                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 750, color: C.text1 }}>All Statuses</Typography>
                    <Typography sx={{ fontSize: '0.68rem', color: C.text4 }}>Show every ticket</Typography>
                  </Box>
                </Box>
              </MenuItem>
              {statusOptions.map(option => {
                const config = getStatus(option.value)
                return (
                  <MenuItem key={option.value} value={option.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: '100%' }}>
                      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: config.accent, flexShrink: 0 }} />
                      <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: config.color }}>
                        {option.label}
                      </Typography>
                    </Box>
                  </MenuItem>
                )
              })}
            </MuiSelect>
          </FormControl>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          {([
            { value: '', label: 'All types' },
            { value: 'general', label: 'General' },
            { value: 'self', label: 'Self' },
          ] as const).map(opt => (
            <Chip
              key={opt.value}
              size="small"
              label={opt.label}
              onClick={() => setScopeFilter(opt.value)}
              sx={{
                height: 32,
                px: 0.5,
                fontWeight: 750,
                fontSize: '0.74rem',
                cursor: 'pointer',
                bgcolor: scopeFilter === opt.value ? C.blue : '#f1f5f9',
                color: scopeFilter === opt.value ? '#fff' : C.text3,
                '&:hover': { bgcolor: scopeFilter === opt.value ? C.blue : '#e2e8f0' },
              }}
            />
          ))}
        </Box>
      </Paper>

      {/* Ticket cards */}
      {isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {[1, 2, 3].map(item => (
            <Paper key={item} elevation={0} sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2.5, border: `1px solid ${C.border}` }}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Skeleton variant="rounded" width={5} height={105} sx={{ borderRadius: 4 }} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="45%" height={26} />
                  <Skeleton width="65%" height={20} />
                  <Skeleton width="35%" height={20} />
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>
      ) : tickets.length === 0 ? (
        <Paper elevation={0} sx={{ py: { xs: 7, sm: 9 }, px: 2, textAlign: 'center', borderRadius: 3, border: `1px dashed ${C.border}`, bgcolor: '#fff' }}>
          <Box sx={{ width: 68, height: 68, borderRadius: '50%', bgcolor: '#eff6ff', color: C.sky, display: 'grid', placeItems: 'center', mx: 'auto', mb: 2 }}>
            <ConfirmationNumberRoundedIcon sx={{ fontSize: 34 }} />
          </Box>
          <Typography sx={{ color: C.text1, fontWeight: 800, fontSize: '1rem' }}>{t('common.noData')}</Typography>
          <Typography sx={{ color: C.text4, fontSize: '0.82rem', mt: 0.5, mb: 2.25 }}>
            {activeTab === 'mine' ? "You haven't raised any tickets yet." : 'No tickets match the selected status.'}
          </Typography>
          {activeTab === 'mine' && (
            <MuiButton
              onClick={() => { setForm({ raised_for: 'self' }); setCreateModal(true) }}
              startIcon={<AddRoundedIcon />}
              variant="contained"
              disableElevation
              sx={{ bgcolor: C.blue, borderRadius: 2, px: 2.25, textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#1d4ed8' } }}
            >
              Raise your first ticket
            </MuiButton>
          )}
        </Paper>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {tickets.map(tk => {
            const raisedById = getRaisedById(tk.raised_by)
            const isMyTicket = raisedById === user?.id
            const isAssignedToMe = getAssignedMemberId(tk.assigned_member) === user?.id
            const alreadyRequested = requestedTicketIds.has(tk.id)
            const status = getStatus(tk.status)

            return (
              <Paper
                key={tk.id}
                elevation={0}
                sx={{
                  position: 'relative',
                  overflow: 'hidden',
                  borderRadius: 2.75,
                  border: `1px solid ${isMyTicket ? '#bfdbfe' : C.border}`,
                  bgcolor: '#fff',
                  boxShadow: isMyTicket ? '0 4px 18px rgba(37,99,235,.07)' : '0 2px 10px rgba(15,23,42,.035)',
                  transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                    borderColor: `${status.accent}70`,
                    boxShadow: `0 8px 24px ${status.accent}14`,
                  },
                }}
              >
                <Box sx={{ position: 'absolute', inset: '0 auto 0 0', width: 5, bgcolor: status.accent }} />
                <Box
                  sx={{
                    pl: { xs: 2.25, sm: 3 },
                    pr: { xs: 1.75, sm: 2.5 },
                    py: { xs: 2, sm: 2.35 },
                    display: 'flex',
                    flexDirection: { xs: 'column', lg: 'row' },
                    alignItems: { xs: 'stretch', lg: 'center' },
                    justifyContent: 'space-between',
                    gap: 2,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                      <Typography sx={{ color: C.text1, fontSize: { xs: '0.94rem', sm: '1rem' }, fontWeight: 800, minWidth: 0, wordBreak: 'break-word' }}>
                        {tk.title}
                      </Typography>
                      <TicketStatusChip status={tk.status} label={t(`tickets.${tk.status}`)} />
                      {tk.raised_for === 'self' && (
                        <Chip
                          size="small"
                          label="Self"
                          icon={<PersonRoundedIcon sx={{ fontSize: '14px !important' }} />}
                          sx={{ height: 26, bgcolor: '#fef3c7', color: '#b45309', fontWeight: 800, fontSize: '0.68rem', '& .MuiChip-icon': { color: '#b45309' } }}
                        />
                      )}
                      {tk.is_overdue && (
                        <Chip
                          size="small"
                          label="Overdue"
                          icon={<WarningAmberRoundedIcon sx={{ fontSize: '14px !important' }} />}
                          sx={{ height: 26, bgcolor: '#fee2e2', color: '#b91c1c', fontWeight: 800, fontSize: '0.68rem', '& .MuiChip-icon': { color: '#dc2626' } }}
                        />
                      )}
                      {isMyTicket && (
                        <Chip size="small" label="My ticket" sx={{ height: 26, bgcolor: '#eff6ff', color: C.blue, fontWeight: 800, fontSize: '0.68rem' }} />
                      )}
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.25, sm: 2 }, flexWrap: 'wrap' }}>
                      <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.55, color: C.text3, fontSize: '0.77rem' }}>
                        <MiscellaneousServicesRoundedIcon sx={{ fontSize: 15, color: C.text4 }} />
                        {tk.service_name || 'Service not specified'}
                      </Typography>
                      {tk.area_name && (
                        <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.55, color: C.text3, fontSize: '0.77rem' }}>
                          <LocationOnRoundedIcon sx={{ fontSize: 15, color: C.text4 }} />
                          {tk.area_name}
                        </Typography>
                      )}
                      {tk.assigned_member_name && (
                        <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.55, color: C.text3, fontSize: '0.77rem' }}>
                          <PersonOutlineRoundedIcon sx={{ fontSize: 15, color: C.text4 }} />
                          {tk.assigned_member_name}
                        </Typography>
                      )}
                      {tk.sla_deadline && (
                        <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.55, color: tk.is_overdue ? '#dc2626' : C.text3, fontSize: '0.77rem', fontWeight: tk.is_overdue ? 700 : 500 }}>
                          <AccessTimeRoundedIcon sx={{ fontSize: 15, color: tk.is_overdue ? '#dc2626' : C.text4 }} />
                          SLA {new Date(tk.sla_deadline).toLocaleDateString()}
                        </Typography>
                      )}
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: { xs: 'stretch', sm: 'flex-end' },
                      flexWrap: 'wrap',
                      gap: 1,
                      pt: { xs: 1.5, lg: 0 },
                      borderTop: { xs: `1px solid ${C.border}`, lg: 'none' },
                      flexShrink: 0,
                      '& > button': { flex: { xs: '1 1 145px', sm: '0 0 auto' }, justifyContent: 'center' },
                    }}
                  >
                    <Tooltip title="View ticket details">
                      <IconButton
                        onClick={() => setDetailTicketId(tk.id)}
                        aria-label={`View ${tk.title}`}
                        sx={{
                          flex: { xs: '0 0 42px !important', sm: '0 0 auto !important' },
                          width: 42,
                          height: 38,
                          borderRadius: 1.75,
                          color: C.blue,
                          bgcolor: '#eff6ff',
                          border: '1px solid #dbeafe',
                          '&:hover': { bgcolor: '#dbeafe' },
                        }}
                      >
                        <VisibilityRoundedIcon sx={{ fontSize: 19 }} />
                      </IconButton>
                    </Tooltip>

                    {isLeader && tk.status === 'pending_member' && (
                      <AppButton
                        size="sm"
                        variant="danger"
                        onClick={() => { setRejectModal(tk); setRejectReason('') }}
                        className="min-h-9.5 rounded-lg px-4"
                      >
                        Reject
                      </AppButton>
                    )}

                    {isMember && tk.status === 'pending_member' && !isMyTicket && tk.raised_for === 'self' && (
                      <AppButton
                        size="sm"
                        disabled={alreadyRequested}
                        loading={requestMutation.isPending && !alreadyRequested}
                        onClick={() => !alreadyRequested && requestMutation.mutate(tk.id)}
                        className={alreadyRequested
                          ? 'min-h-9.5 rounded-lg border border-slate-200 bg-slate-100 px-4 text-slate-400 cursor-not-allowed'
                          : 'min-h-9.5 rounded-lg bg-purple-600 px-4 text-white hover:bg-purple-700'}
                      >
                        {alreadyRequested ? (
                          <span className="inline-flex items-center gap-1.5"><CheckCircleRoundedIcon sx={{ fontSize: 16 }} /> Requested</span>
                        ) : 'Request to Resolve'}
                      </AppButton>
                    )}

                    {tk.status === 'pending_member' && !isMyTicket && tk.raised_for === 'general' && (
                      <AppButton
                        size="sm"
                        loading={claimMutation.isPending}
                        onClick={() => claimMutation.mutate(tk.id)}
                        className="min-h-9.5 rounded-lg bg-amber-600 px-4 text-white hover:bg-amber-700"
                      >
                        <span className="inline-flex items-center gap-1.5"><CheckCircleRoundedIcon sx={{ fontSize: 16 }} /> Claim & Resolve</span>
                      </AppButton>
                    )}

                    {tk.status === 'in_progress' && isAssignedToMe && (
                      <>
                        <AppButton
                          size="sm"
                          onClick={() => { setResolveModal(tk); setResolutionNote(''); setResolutionFile(null) }}
                          className="min-h-9.5 rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700"
                        >
                          <span className="inline-flex items-center gap-1.5"><CloudUploadRoundedIcon sx={{ fontSize: 16 }} /> Submit Resolution</span>
                        </AppButton>
                        {tk.raised_for === 'general' && (
                          <AppButton
                            size="sm"
                            variant="secondary"
                            loading={withdrawGeneralMutation.isPending}
                            onClick={() => {
                              if (window.confirm("Withdraw from this ticket? It will go back to the open pool for anyone else to claim.")) {
                                withdrawGeneralMutation.mutate(tk.id)
                              }
                            }}
                            className="min-h-9.5 rounded-lg px-4"
                          >
                            Can't Complete — Withdraw
                          </AppButton>
                        )}
                      </>
                    )}

                    {isMyTicket && tk.status === 'pending_member' && tk.raised_for === 'self' && (
                      <AppButton
                        size="sm"
                        variant="secondary"
                        onClick={() => openMemberRequests(tk)}
                        className="min-h-9.5 rounded-lg px-4"
                      >
                        <span className="inline-flex items-center gap-1.5"><GroupsRoundedIcon sx={{ fontSize: 16 }} /> Select Member</span>
                      </AppButton>
                    )}

                    {isMyTicket && tk.status === 'pending_approval' && (
                      <AppButton
                        size="sm"
                        onClick={() => { setRateModal(tk); setRating(0); setRatingComment('') }}
                        className="min-h-9.5 rounded-lg bg-amber-500 px-4 text-white hover:bg-amber-600"
                      >
                        Approve & Rate
                      </AppButton>
                    )}
                  </Box>
                </Box>
              </Paper>
            )
          })}
        </Box>
      )}

      {/* Create ticket modal */}
      <Modal
        open={createModal}
        onClose={() => { setCreateModal(false); setForm({}); setProofFileUploading(false) }}
        title="Raise a Ticket"
        size="lg"
      >
        {createMutation.isPending && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}

        <Box sx={{ mx: { xs: -0.25, sm: 0 } }}>
          {/* Premium form header */}
          <Box
            sx={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: 3,
              px: { xs: 2, sm: 2.75 },
              py: { xs: 2, sm: 2.4 },
              mb: 2.25,

              border: '1px solid #bbf7d0',
              background: `
                linear-gradient(
                  120deg,
                  #ecfdf5 0%,
                  #f0fdf4 52%,
                  #ffffff 100%
                )
              `,

              boxShadow: '0 10px 28px rgba(5,150,105,.10)',
            }}
          >
            {/* Decorative background shapes */}
            <Box
              sx={{
                position: 'absolute',
                width: 125,
                height: 125,
                borderRadius: '50%',
                bgcolor: 'rgba(16,185,129,.10)',
                top: -58,
                right: -28,
                pointerEvents: 'none',
              }}
            />

            <Box
              sx={{
                position: 'absolute',
                width: 75,
                height: 75,
                borderRadius: '50%',
                bgcolor: 'rgba(45,212,191,.10)',
                bottom: -38,
                right: 105,
                pointerEvents: 'none',
              }}
            />

            <Box
              sx={{
                position: 'absolute',
                width: 30,
                height: 30,
                borderRadius: '50%',
                border: '7px solid rgba(5,150,105,.06)',
                top: 18,
                right: { xs: 18, sm: 150 },
                pointerEvents: 'none',
              }}
            />

            {/* Heading */}
            <Box
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.5,
                zIndex: 1,
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  flexShrink: 0,

                  display: 'grid',
                  placeItems: 'center',

                  background: 'linear-gradient(145deg, #059669, #0f766e)',
                  color: '#ffffff',

                  border: '2px solid rgba(255,255,255,.90)',
                  boxShadow: '0 7px 18px rgba(5,150,105,.20)',
                }}
              >
                <ConfirmationNumberRoundedIcon sx={{ fontSize: 23 }} />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    color: '#1e293b',
                    fontWeight: 800,
                    fontSize: {
                      xs: '0.98rem',
                      sm: '1.08rem',
                    },
                    lineHeight: 1.35,
                  }}
                >
                  Tell us what support you need
                </Typography>

                <Typography
                  sx={{
                    color: '#64748b',
                    fontSize: '0.76rem',
                    lineHeight: 1.6,
                    mt: 0.4,
                    maxWidth: 520,
                  }}
                >
                  Clear details help the leader review and assign your request faster.
                </Typography>
              </Box>
            </Box>

            {/* Steps */}
            <Box
              sx={{
                position: 'relative',
                zIndex: 1,
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(3, 1fr)',
                },
                gap: {
                  xs: 0.8,
                  sm: 1,
                },
                mt: 2,
              }}
            >
              {[
                ['1', 'Issue details'],
                ['2', 'Select service'],
                ['3', 'Add proof'],
              ].map(([step, label]) => (
                <Box
                  key={step}
                  sx={{
                    minWidth: 0,
                    minHeight: 38,
                    px: { xs: 1, sm: 1.1 },
                    py: 0.7,

                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.8,

                    borderRadius: 1.75,
                    bgcolor: 'rgba(255,255,255,.70)',
                    border: '1px solid rgba(16,185,129,.14)',
                  }}
                >
                  <Box
                    sx={{
                      width: 23,
                      height: 23,
                      borderRadius: '50%',
                      flexShrink: 0,

                      display: 'grid',
                      placeItems: 'center',

                      bgcolor: '#d1fae5',
                      color: '#047857',

                      fontSize: '0.66rem',
                      fontWeight: 800,
                      border: '1px solid #a7f3d0',
                    }}
                  >
                    {step}
                  </Box>

                  <Typography
                    sx={{
                      color: '#475569',
                      fontSize: {
                        xs: '0.68rem',
                        sm: '0.7rem',
                      },
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {label}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Ticket type — General vs Self */}
          <Box sx={{ border: `1px solid ${C.border}`, borderRadius: 3, bgcolor: '#fff', overflow: 'hidden', mb: 2 }}>
            <Box sx={{ px: { xs: 1.75, sm: 2.25 }, py: 1.55, bgcolor: C.surface, borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 1.1 }}>
              <Box sx={{ width: 32, height: 32, borderRadius: 1.5, bgcolor: '#fef3c7', color: '#b45309', display: 'grid', placeItems: 'center' }}>
                <GroupsRoundedIcon sx={{ fontSize: 18 }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: C.text1 }}>What is this ticket for?</Typography>
                <Typography sx={{ fontSize: '0.68rem', color: C.text4 }}>Same process either way — this just helps us route and report on it correctly</Typography>
              </Box>
            </Box>
            <Box sx={{ p: { xs: 1.75, sm: 2.25 }, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
              {([
                { value: 'self', title: 'My own problem', desc: 'A personal issue — you pick one member to work with directly', icon: <PersonRoundedIcon sx={{ fontSize: 20 }} /> },
                { value: 'general', title: 'General issue', desc: 'A community/public problem — any member can pick it up and fix it', icon: <ArticleRoundedIcon sx={{ fontSize: 20 }} /> },
              ] as const).map(opt => {
                const selected = (form.raised_for ?? 'self') === opt.value
                return (
                  <Box
                    key={opt.value}
                    role="button"
                    onClick={() => setForm(p => ({ ...p, raised_for: opt.value, service: undefined }))}
                    sx={{
                      cursor: 'pointer',
                      borderRadius: 2.5,
                      border: `2px solid ${selected ? C.blue : C.border}`,
                      bgcolor: selected ? '#eff6ff' : '#fff',
                      p: 1.75,
                      display: 'flex',
                      gap: 1.25,
                      alignItems: 'flex-start',
                      transition: 'all .15s',
                      '&:hover': { borderColor: selected ? C.blue : '#93c5fd' },
                    }}
                  >
                    <Box sx={{ width: 36, height: 36, borderRadius: 1.75, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: selected ? C.blue : '#f1f5f9', color: selected ? '#fff' : C.text4 }}>
                      {opt.icon}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: selected ? C.blue : C.text1 }}>{opt.title}</Typography>
                      <Typography sx={{ fontSize: '0.7rem', color: C.text4, mt: 0.25 }}>{opt.desc}</Typography>
                    </Box>
                  </Box>
                )
              })}
            </Box>
          </Box>

          {/* Ticket information */}
          <Box sx={{ border: `1px solid ${C.border}`, borderRadius: 3, bgcolor: '#fff', overflow: 'hidden', mb: 2 }}>
            <Box sx={{ px: { xs: 1.75, sm: 2.25 }, py: 1.55, bgcolor: C.surface, borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 1.1 }}>
              <Box sx={{ width: 32, height: 32, borderRadius: 1.5, bgcolor: '#e0f2fe', color: C.sky, display: 'grid', placeItems: 'center' }}>
                <ArticleRoundedIcon sx={{ fontSize: 18 }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: C.text1 }}>Ticket information</Typography>
                <Typography sx={{ fontSize: '0.68rem', color: C.text4 }}>Enter a short title and describe the problem</Typography>
              </Box>
            </Box>

            <Box sx={{ p: { xs: 1.75, sm: 2.25 } }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr .9fr' }, gap: 1.75 }}>
                <TextField
                  fullWidth
                  label="Ticket title"
                  placeholder="Example: Street light is not working"
                  value={form.title ?? ''}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  helperText={`${String(form.title ?? '').length} characters`}
                  slotProps={{
                    input : { startAdornment:( <InputAdornment position="start"> <DescriptionRoundedIcon sx={{ mr: 1, fontSize: 19, color: C.text4 }} /> </InputAdornment>)},
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      bgcolor: '#fff',
                      '& fieldset': { borderColor: C.border },
                      '&:hover fieldset': { borderColor: '#93c5fd' },
                      '&.Mui-focused fieldset': { borderColor: C.blue },
                    },
                    '& .MuiInputLabel-root.Mui-focused': { color: C.blue },
                    '& .MuiFormHelperText-root': { mx: 0.25, color: C.text4, textAlign: 'right', fontSize: '0.66rem' },
                  }}
                />

                <TextField
                  select
                  fullWidth
                  label="Service category"
                  value={form.service ?? ''}
                  onChange={e =>
                    setForm(p => ({
                      ...p,
                      service: e.target.value,
                    }))
                  }
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <CategoryRoundedIcon
                            sx={{
                              fontSize: 19,
                              color: C.text4,
                            }}
                          />
                        </InputAdornment>
                      ),
                    },

                    select: {
                      displayEmpty: true,
                      MenuProps: {
                        slotProps: {
                          paper: {
                            sx: {
                              mt: 0.75,
                              maxHeight: 320,
                              borderRadius: 2.5,
                              border: `1px solid ${C.border}`,
                              boxShadow: '0 16px 40px rgba(15,23,42,.14)',

                              '& .MuiMenuItem-root': {
                                mx: 0.75,
                                my: 0.35,
                                borderRadius: 1.5,
                                minHeight: 50,
                              },
                            },
                          },
                        },
                      },
                    },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      bgcolor: '#fff',

                      '& fieldset': {
                        borderColor: C.border,
                      },

                      '&:hover fieldset': {
                        borderColor: '#93c5fd',
                      },

                      '&.Mui-focused fieldset': {
                        borderColor: C.blue,
                      },
                    },

                    '& .MuiInputLabel-root.Mui-focused': {
                      color: C.blue,
                    },
                  }}
                >
                  <MenuItem value="" disabled>
                    <Typography sx={{ color: C.text4, fontSize: '0.82rem' }}>Choose the related service</Typography>
                  </MenuItem>
                  {services
                    .filter((service: any) => service.is_active)
                    .filter((service: any) => {
                      const scope = form.raised_for
                      return service.scope === 'both' || !scope || service.scope === scope
                    })
                    .map((service: any) => (
                    <MenuItem key={service.id} value={service.id}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ color: C.text1, fontSize: '0.8rem', fontWeight: 750, whiteSpace: 'normal' }}>
                          {service.name}
                        </Typography>
                        <Typography sx={{ color: C.text4, fontSize: '0.67rem', mt: 0.2, whiteSpace: 'normal' }}>
                          {service.department_name} • {service.sla_days} day SLA
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </TextField>
              </Box>

              <TextField
                fullWidth
                multiline
                minRows={4}
                maxRows={8}
                label="Describe the issue"
                placeholder="Explain what happened, where the issue is located, and any details that can help the resolver..."
                value={form.description ?? ''}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                helperText={`${String(form.description ?? '').length} characters • Add location or timing details when relevant`}
                sx={{
                  mt: 1.75,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: '#fff',
                    alignItems: 'flex-start',
                    '& fieldset': { borderColor: C.border },
                    '&:hover fieldset': { borderColor: '#93c5fd' },
                    '&.Mui-focused fieldset': { borderColor: C.blue },
                  },
                  '& .MuiInputLabel-root.Mui-focused': { color: C.blue },
                  '& .MuiFormHelperText-root': { mx: 0.25, color: C.text4, fontSize: '0.66rem' },
                }}
              />
            </Box>
          </Box>

          {/* Proof upload */}
          <Box sx={{ border: `1px solid ${C.border}`, borderRadius: 3, bgcolor: '#fff', overflow: 'hidden' }}>
            <Box sx={{ px: { xs: 1.75, sm: 2.25 }, py: 1.55, bgcolor: C.surface, borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1 }}>
                <Box sx={{ width: 32, height: 32, borderRadius: 1.5, bgcolor: '#ede9fe', color: '#7c3aed', display: 'grid', placeItems: 'center' }}>
                  <CloudUploadRoundedIcon sx={{ fontSize: 18 }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: C.text1 }}>Supporting proof</Typography>
                  <Typography sx={{ fontSize: '0.68rem', color: C.text4 }}>Optional image or PDF document</Typography>
                </Box>
              </Box>
              <Chip label="Optional" size="small" sx={{ height: 22, bgcolor: '#f1f5f9', color: C.text3, fontSize: '0.64rem', fontWeight: 750 }} />
            </Box>

            <Box sx={{ p: { xs: 1.75, sm: 2.25 } }}>
              <Box
                component="label"
                sx={{
                  cursor: 'pointer',
                  minHeight: { xs: 130, sm: 145 },
                  borderRadius: 2.5,
                  border: `2px dashed ${form.proof?.[0] ? '#86efac' : '#cbd5e1'}`,
                  bgcolor: form.proof?.[0] ? '#f0fdf4' : '#f8fafc',
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: { xs: 1.1, sm: 2 },
                  px: 2,
                  py: 2.25,
                  textAlign: { xs: 'center', sm: 'left' },
                  transition: 'all .18s ease',
                  '&:hover': { borderColor: C.blue, bgcolor: '#eff6ff', transform: 'translateY(-1px)' },
                }}
              >
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={e => {
                    setProofFileUploading(true)
                    const files = e.target.files
                    setTimeout(() => { setForm(p => ({ ...p, proof: files })); setProofFileUploading(false) }, 400)
                  }}
                />

                <Box sx={{ width: 52, height: 52, borderRadius: 2.25, bgcolor: form.proof?.[0] ? '#dcfce7' : '#dbeafe', color: form.proof?.[0] ? '#16a34a' : C.blue, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  {form.proof?.[0] ? <TaskAltRoundedIcon sx={{ fontSize: 27 }} /> : <CloudUploadRoundedIcon sx={{ fontSize: 27 }} />}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: C.text1 }}>
                    {form.proof?.[0]
                      ? ((form.raised_for ?? 'self') === 'general' ? "'Before' photo selected" : 'Proof file selected')
                      : ((form.raised_for ?? 'self') === 'general' ? "Click to add a 'before' photo" : 'Click to choose a proof file')}
                  </Typography>
                  <Typography sx={{ mt: 0.35, fontSize: '0.7rem', color: C.text4, lineHeight: 1.5 }}>
                    {form.proof?.[0] ? form.proof[0].name : 'Upload JPG, PNG, WEBP or PDF from your device'}
                  </Typography>
                  <Typography sx={{ mt: 0.65, fontSize: '0.68rem', fontWeight: 700, color: form.proof?.[0] ? '#16a34a' : C.blue }}>
                    {form.proof?.[0] ? 'Click here to replace this file' : 'Browse file'}
                  </Typography>
                </Box>
              </Box>

              {proofFileUploading && (
                <Box sx={{ mt: 1.25, display: 'flex', alignItems: 'center', gap: 1, color: '#d97706' }}>
                  <Box sx={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid #fde68a', borderTopColor: '#d97706', animation: 'spin 1s linear infinite', '@keyframes spin': { to: { transform: 'rotate(360deg)' } } }} />
                  <Typography sx={{ fontSize: '0.7rem', fontWeight: 700 }}>Reading selected file...</Typography>
                </Box>
              )}
            </Box>
          </Box>

          {/* Review note and actions */}
          <Box sx={{ mt: 2, p: 1.5, borderRadius: 2.25, bgcolor: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'flex-start', gap: 1.1 }}>
            <Box sx={{ width: 27, height: 27, borderRadius: 1.25, bgcolor: '#dbeafe', color: C.blue, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: '0.73rem', fontWeight: 800, color: '#1e40af' }}>What happens after submission?</Typography>
              <Typography sx={{ mt: 0.25, fontSize: '0.68rem', lineHeight: 1.55, color: '#3b82f6' }}>
                The ticket goes to the Leader for review. After approval, eligible members can request to resolve it.
              </Typography>
            </Box>
          </Box>

          <Box sx={{ mt: 2.25, pt: 2, borderTop: `1px solid ${C.border}`, display: 'flex', flexDirection: { xs: 'column-reverse', sm: 'row' }, justifyContent: 'flex-end', gap: 1 }}>
            <AppButton
              variant="secondary"
              onClick={() => { setCreateModal(false); setForm({}) }}
              className="min-h-11 w-full rounded-xl px-5 sm:w-auto"
            >
              Cancel
            </AppButton>
            <AppButton
              loading={createMutation.isPending}
              disabled={proofFileUploading}
              onClick={() => createMutation.mutate()}
              className="min-h-11 w-full rounded-xl bg-blue-600 px-5 text-white shadow-lg shadow-blue-200 hover:bg-blue-700 sm:w-auto"
            >
              <span className="inline-flex items-center gap-2">
                {!createMutation.isPending && <SendRoundedIcon sx={{ fontSize: 17 }} />}
                {proofFileUploading ? 'Waiting for file...' : 'Submit Ticket'}
              </span>
            </AppButton>
          </Box>
        </Box>
      </Modal>

      {/* Ticket detail modal */}
      <Modal open={detailTicketId !== null} onClose={() => setDetailTicketId(null)} title="Ticket Details" size="lg">
        {detailLoading ? (
          <div className="space-y-3 py-3">
            <Skeleton variant="rounded" height={70} />
            <Skeleton variant="rounded" height={170} />
            <Skeleton variant="rounded" height={100} />
          </div>
        ) : detailData ? (
          <div className="space-y-5 text-sm">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Ticket overview</p>
                  <p className="mt-1 wrap-break-word text-base font-bold text-slate-800">{detailData.title}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <TicketStatusChip status={detailData.status} label={t(`tickets.${detailData.status}`)} />
                  {detailData.is_overdue && (
                    <Chip size="small" label="Overdue" sx={{ height: 26, bgcolor: '#fee2e2', color: '#b91c1c', fontWeight: 800, fontSize: '0.68rem' }} />
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ['Service', detailData.service?.name ?? detailData.service_name],
                ['Ticket Type', detailData.raised_for === 'self' ? 'Self (personal issue)' : 'General (community issue)'],
                ['Department', detailData.service?.department?.name ?? detailData.department_name],
                ['Area', detailData.area_name],
                ['Raised By', detailData.raised_by?.full_name ?? detailData.raised_by_name],
                ['Assigned To', detailData.assigned_member?.full_name ?? detailData.assigned_member_name ?? '—'],
                ['Leader', detailData.leader?.full_name ?? detailData.leader_name ?? '—'],
                ['Created', new Date(detailData.created_at).toLocaleString()],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-100 bg-white px-3.5 py-3 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
                  <p className="mt-1 wrap-break-word font-semibold text-slate-700">{value || '—'}</p>
                </div>
              ))}

              {detailData.sla_deadline && (
                <div className={`rounded-xl border px-3.5 py-3 shadow-sm ${detailData.is_overdue ? 'border-red-100 bg-red-50' : 'border-slate-100 bg-white'}`}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">SLA Deadline</p>
                  <p className={`mt-1 font-semibold ${detailData.is_overdue ? 'text-red-600' : 'text-slate-700'}`}>
                    {new Date(detailData.sla_deadline).toLocaleDateString()}{detailData.is_overdue && ' • Overdue'}
                  </p>
                </div>
              )}

              {detailData.resolved_at && (
                <div className="rounded-xl border border-slate-100 bg-white px-3.5 py-3 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Resolved At</p>
                  <p className="mt-1 font-semibold text-slate-700">{new Date(detailData.resolved_at).toLocaleString()}</p>
                </div>
              )}

              {detailData.rating !== null && detailData.rating !== undefined && (
                <div className="rounded-xl border border-slate-100 bg-white px-3.5 py-3 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Rating</p>
                  <p className={`mt-1 text-lg font-extrabold ${detailData.rating >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {detailData.rating > 0 ? `+${detailData.rating}` : detailData.rating} / 5
                  </p>
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Description</p>
              <p className="whitespace-pre-wrap rounded-2xl border border-slate-100 bg-slate-50 p-4 leading-6 text-slate-700">{detailData.description || '—'}</p>
            </div>

            {detailData.raised_for === 'general' && detailData.proof_url && detailData.resolution_proof_url &&
              /\.(jpg|jpeg|png|gif|webp)$/i.test(detailData.proof_url) &&
              /\.(jpg|jpeg|png|gif|webp)$/i.test(detailData.resolution_proof_url) ? (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Before &amp; After</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <p className="bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500">Before</p>
                    <img src={detailData.proof_url} alt="Before" className="max-h-72 w-full object-contain" />
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50">
                    <p className="bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">After</p>
                    <img src={detailData.resolution_proof_url} alt="After" className="max-h-72 w-full object-contain" />
                  </div>
                </div>
              </div>
            ) : (
              <>
                {detailData.proof_url && (
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {detailData.raised_for === 'general' ? 'Before (problem reported)' : 'Proof'}
                    </p>
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                      {/\.(jpg|jpeg|png|gif|webp)$/i.test(detailData.proof_url) ? (
                        <img src={detailData.proof_url} alt="Proof" className="max-h-72 w-full object-contain" />
                      ) : (
                        <a href={detailData.proof_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-4 font-semibold text-blue-600 transition hover:bg-blue-50">
                          <DescriptionRoundedIcon sx={{ fontSize: 20 }} /> View attached proof
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {detailData.resolution_note && (
                  <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-blue-700">Resolution Note</p>
                    <p className="whitespace-pre-wrap leading-6 text-slate-700">{detailData.resolution_note}</p>
                  </div>
                )}

                {detailData.resolution_proof_url && (
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {detailData.raised_for === 'general' ? 'After (fixed)' : 'Resolution Proof'}
                    </p>
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                      {/\.(jpg|jpeg|png|gif|webp)$/i.test(detailData.resolution_proof_url) ? (
                        <img src={detailData.resolution_proof_url} alt="Resolution proof" className="max-h-72 w-full object-contain" />
                      ) : (
                        <a href={detailData.resolution_proof_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-4 font-semibold text-blue-600 transition hover:bg-blue-50">
                          <DescriptionRoundedIcon sx={{ fontSize: 20 }} /> View resolution proof
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {detailData.rating_comment && (
              <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-amber-700">Rating Comment</p>
                <p className="leading-6 text-slate-700">{detailData.rating_comment}</p>
              </div>
            )}

            {detailData.rejection_reason && (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-red-700">Rejection Reason</p>
                <p className="leading-6 text-slate-700">{detailData.rejection_reason}</p>
              </div>
            )}

            {detailData.progress_updates && detailData.progress_updates.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Progress Updates</p>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">{detailData.progress_updates.length}</span>
                </div>
                <div className="space-y-2.5">
                  {detailData.progress_updates.map((update: any) => (
                    <div key={update.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                        <span className="text-xs font-bold text-slate-700">{update.author_name}</span>
                        <span className="text-xs capitalize text-slate-400">({update.author_role})</span>
                        <span className="text-xs text-slate-400 sm:ml-auto">{new Date(update.created_at).toLocaleString()}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap leading-6 text-slate-700">{update.note}</p>
                      {update.attachment && (
                        <a href={update.attachment} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline">
                          <DescriptionRoundedIcon sx={{ fontSize: 16 }} /> View attachment
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailTicketId && ['in_progress', 'pending_member', 'pending_approval'].includes(detailData.status) && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Post Progress Update</p>
                <textarea
                  className="min-h-22.5 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  rows={3}
                  placeholder="Describe your progress..."
                  value={progressNote}
                  onChange={e => setProgressNote(e.target.value)}
                />
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={e => setProgressFile(e.target.files?.[0] ?? null)}
                    className="min-w-0 max-w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-600"
                  />
                  <button
                    disabled={!progressNote.trim() || postingProgress}
                    onClick={async () => {
                      if (!progressNote.trim() || !detailTicketId) return
                      setPostingProgress(true)
                      try {
                        const fd = new FormData()
                        fd.append('note', progressNote)
                        if (progressFile) fd.append('attachment', progressFile)
                        await progressApi.post(detailTicketId, fd)
                        setProgressNote('')
                        setProgressFile(null)
                        qc.invalidateQueries({ queryKey: ['ticket-detail', detailTicketId] })
                      } catch { }
                      setPostingProgress(false)
                    }}
                    className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto sm:w-auto"
                  >
                    {postingProgress ? 'Posting...' : 'Post Update'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* Submit resolution modal */}
      <Modal
        open={!!resolveModal}
        onClose={() => { setResolveModal(null); setResolutionNote(''); setResolutionFile(null) }}
        title="Submit Resolution"
      >
        {resolveMutation.isPending && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
        <div className="space-y-5">
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Selected ticket</p>
            <p className="mt-1 wrap-break-word font-bold text-slate-800">{resolveModal?.title}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">Resolution Note <span className="text-red-500">*</span></label>
            <textarea
              className="min-h-31.25 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              rows={5}
              value={resolutionNote}
              placeholder="Describe how you resolved the problem..."
              onChange={e => setResolutionNote(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">
              {resolveModal?.raised_for === 'general' ? "'After' Photo — show it fixed" : 'Proof Photo / Document'}{' '}
              <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 transition hover:border-blue-300 hover:bg-blue-50/60">
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={e => {
                  setResolutionFileUploading(true)
                  const file = e.target.files?.[0] ?? null
                  setTimeout(() => { setResolutionFile(file); setResolutionFileUploading(false) }, 400)
                }}
              />
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-600"><CloudUploadRoundedIcon sx={{ fontSize: 22 }} /></div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-700">Choose resolution proof</p>
                <p className="truncate text-xs text-slate-400">{resolutionFile?.name || 'Image or PDF'}</p>
              </div>
            </label>
            {resolutionFileUploading && <p className="text-xs font-medium text-amber-600">Reading file...</p>}
            {!resolutionFileUploading && resolutionFile && <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-600"><CheckCircleRoundedIcon sx={{ fontSize: 16 }} /> {resolutionFile.name}</p>}
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <AppButton variant="secondary" onClick={() => { setResolveModal(null); setResolutionNote(''); setResolutionFile(null) }} className="w-full sm:w-auto">Cancel</AppButton>
            <AppButton
              loading={resolveMutation.isPending}
              disabled={!resolutionNote.trim() || resolutionFileUploading}
              onClick={() => resolveModal && resolveMutation.mutate({ id: resolveModal.id })}
              className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
            >
              {resolutionFileUploading ? 'Waiting for file...' : 'Submit Resolution'}
            </AppButton>
          </div>
        </div>
      </Modal>

      {/* Approve and rate modal */}
      <Modal open={!!rateModal} onClose={() => setRateModal(null)} title="Approve & Rate Resolution">
        {rateMutation.isPending && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
        <div className="space-y-5">
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Reviewing resolution</p>
            <p className="mt-1 wrap-break-word font-bold text-slate-800">{rateModal?.title}</p>
          </div>
          {rateModal?.resolution_note && (
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-700">Member's resolution</p>
              <p className="whitespace-pre-wrap leading-6 text-slate-700">{rateModal.resolution_note}</p>
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <label className="text-sm font-semibold text-slate-700">Rate the resolution <span className="text-xs font-normal text-slate-400">(−5 worst · 0 neutral · +5 best)</span></label>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
              {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(value => (
                <button
                  key={value}
                  onClick={() => setRating(value)}
                  className={`h-10 rounded-xl border-2 text-sm font-bold transition-all ${
                    rating === value
                      ? value >= 0
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-100'
                        : 'border-red-500 bg-red-500 text-white shadow-md shadow-red-100'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {value > 0 ? `+${value}` : value}
                </button>
              ))}
            </div>
          </div>
          <Input label="Comment (optional)" value={ratingComment} onChange={e => setRatingComment(e.target.value)} placeholder="Any feedback for the member..." />
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <AppButton variant="secondary" onClick={() => setRateModal(null)} className="w-full sm:w-auto">Cancel</AppButton>
            <AppButton
              loading={rateMutation.isPending}
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
              onClick={() => rateModal && rateMutation.mutate({ id: rateModal.id, rating, comment: ratingComment })}
            >
              Close Ticket & Submit Rating
            </AppButton>
          </div>
        </div>
      </Modal>

      {/* Select member modal */}
      <Modal open={!!memberReqModal} onClose={() => setMemberReqModal(null)} title="Select a Member to Resolve">
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-slate-600">
            Choose who will resolve <strong className="text-slate-800">{memberReqModal?.title}</strong>. The selected member will be notified and the SLA timer will start.
          </div>
          {memberRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400"><GroupsRoundedIcon /></div>
              <p className="mt-3 font-bold text-slate-600">No requests yet</p>
              <p className="mt-1 text-sm text-slate-400">Members who request to resolve will appear here.</p>
            </div>
          ) : memberRequests.map((req, idx) => (
            <div key={req.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="wrap-break-word font-bold text-slate-800">
                  {req.member?.full_name}
                  {idx === 0 && (req.member?.star_count ?? 0) > 0 && (
                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">Highest rated</span>
                  )}
                </p>
                <p className="mt-1 text-sm text-slate-500">⭐ {req.member?.star_count ?? 0} total stars · {req.member?.tickets_rated ?? 0} tickets rated</p>
                <p className="mt-1 text-xs text-slate-400">Requested: {new Date(req.requested_at).toLocaleString()}</p>
              </div>
              <AppButton
                size="sm"
                loading={selectMemberMutation.isPending}
                onClick={() => memberReqModal && selectMemberMutation.mutate({ ticketId: memberReqModal.id, reqId: req.id })}
                className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
              >
                Select Member
              </AppButton>
            </div>
          ))}
        </div>
      </Modal>

      {/* Reject modal */}
      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Ticket">
        {rejectMutation.isPending && <LinearProgress color="error" sx={{ mb: 2, borderRadius: 2 }} />}
        <div className="space-y-5">
          <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-red-600">Ticket to reject</p>
            <p className="mt-1 wrap-break-word font-bold text-slate-800">{rejectModal?.title}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-slate-700">Reason <span className="text-red-500">*</span></label>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Explain why this ticket is being rejected..."
              rows={4}
              className="min-h-26.25 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition focus:border-red-500 focus:ring-4 focus:ring-red-100"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={rejectReason.length > 0 && rejectReason.length < 10 ? 'text-red-500' : 'text-slate-400'}>Minimum 10 characters</span>
              <span className="text-slate-400">{rejectReason.length} characters</span>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <AppButton variant="secondary" onClick={() => setRejectModal(null)} className="w-full sm:w-auto">Cancel</AppButton>
            <AppButton
              variant="danger"
              loading={rejectMutation.isPending}
              disabled={rejectReason.length < 10}
              onClick={() => rejectModal && rejectMutation.mutate({ id: rejectModal.id, reason: rejectReason })}
              className="w-full sm:w-auto"
            >
              Reject Ticket
            </AppButton>
          </div>
        </div>
      </Modal>
    </Box>
  )
}
