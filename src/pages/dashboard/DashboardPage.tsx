import React from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { ticketsApi } from '../../api/tickets'
import type { Ticket as TicketType } from '../../types'

import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material'

import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import ConfirmationNumberRoundedIcon from '@mui/icons-material/ConfirmationNumberRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import FiberManualRecordRoundedIcon from '@mui/icons-material/FiberManualRecordRounded'
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded'
import MiscellaneousServicesRoundedIcon from '@mui/icons-material/MiscellaneousServicesRounded'
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import ShareRoundedIcon from '@mui/icons-material/ShareRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'

const C = {
  blue: '#2563eb',
  blueDark: '#1d4ed8',
  sky: '#0ea5e9',
  navy: '#0f172a',
  text1: '#334155',
  text2: '#475569',
  text3: '#64748b',
  text4: '#94a3b8',
  border: '#e2e8f0',
  surface: '#f8fafc',
}

const STATUS: Record<string, { color: string; bg: string; accent: string; label: string }> = {
  pending_leader: {
    color: '#92400e',
    bg: '#fffbeb',
    accent: '#f59e0b',
    label: 'Pending Leader',
  },
  pending_member: {
    color: '#075985',
    bg: '#e0f2fe',
    accent: C.sky,
    label: 'Pending Member',
  },
  in_progress: {
    color: '#6b21a8',
    bg: '#f3e8ff',
    accent: '#9333ea',
    label: 'In Progress',
  },
  pending_approval: {
    color: '#92400e',
    bg: '#fffbeb',
    accent: '#f59e0b',
    label: 'Pending Approval',
  },
  resolved: {
    color: '#14532d',
    bg: '#dcfce7',
    accent: '#16a34a',
    label: 'Resolved',
  },
  rejected: {
    color: '#7f1d1d',
    bg: '#fee2e2',
    accent: '#dc2626',
    label: 'Rejected',
  },
  withdrawn: {
    color: '#334155',
    bg: '#f1f5f9',
    accent: '#64748b',
    label: 'Withdrawn',
  },
}

const getStatus = (status: string) =>
  STATUS[status] ?? {
    color: C.text3,
    bg: C.surface,
    accent: C.text4,
    label: status,
  }

const roleColor: Record<string, string> = {
  leader: '#1d4ed8',
  member: '#7c3aed',
  beneficiary: '#059669',
  admin: '#dc2626',
  super_admin: '#0f172a',
}

const SectionHeading: React.FC<{
  icon: React.ReactNode
  title: string
  subtitle?: string
}> = ({ icon, title, subtitle }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
    <Box
      sx={{
        width: 36,
        height: 36,
        borderRadius: 1.75,
        bgcolor: '#eff6ff',
        color: C.blue,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ color: C.text1, fontSize: '0.9rem', fontWeight: 800 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ color: C.text4, fontSize: '0.7rem', mt: 0.15 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  </Box>
)

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation()
  const user = useAuthStore(state => state.user)

  const { data: ticketData, isLoading: ticketsLoading } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: () => ticketsApi.list().then(response => response.data),
  })

  const tickets: TicketType[] = ticketData?.results ?? ticketData ?? []
  const open = tickets.filter(
    ticket => !['resolved', 'rejected', 'withdrawn'].includes(ticket.status),
  ).length
  const resolved = tickets.filter(ticket => ticket.status === 'resolved').length
  const pending = tickets.filter(ticket =>
    ['pending_leader', 'pending_member'].includes(ticket.status),
  ).length

  const dashboardStats = [
    {
      label: 'Total Tickets',
      value: tickets.length,
      icon: <ConfirmationNumberRoundedIcon sx={{ fontSize: 19, color: C.blue }} />,
      bg: '#dbeafe',
    },
    {
      label: 'Open Tickets',
      value: open,
      icon: <TrendingUpRoundedIcon sx={{ fontSize: 19, color: C.sky }} />,
      bg: '#e0f2fe',
    },
    {
      label: 'Pending',
      value: pending,
      icon: <PendingActionsRoundedIcon sx={{ fontSize: 19, color: '#d97706' }} />,
      bg: '#fef3c7',
    },
    {
      label: 'Resolved',
      value: resolved,
      icon: <CheckCircleRoundedIcon sx={{ fontSize: 19, color: '#16a34a' }} />,
      bg: '#dcfce7',
    },
  ]

  const quickActions = [
    {
      label: 'Raise a new ticket',
      description: 'Submit a service request',
      path: '/app/tickets',
      icon: <ConfirmationNumberRoundedIcon sx={{ fontSize: 18 }} />,
      color: C.blue,
      bg: '#eff6ff',
    },
    {
      label: 'View my referrals',
      description: 'Share and review referrals',
      path: '/referrals',
      icon: <ShareRoundedIcon sx={{ fontSize: 18 }} />,
      color: '#7c3aed',
      bg: '#f5f3ff',
    },
    {
      label: 'Edit my profile',
      description: 'Update account information',
      path: '/profile',
      icon: <EditRoundedIcon sx={{ fontSize: 18 }} />,
      color: '#0f766e',
      bg: '#f0fdfa',
    },
  ]

  return (
    <Box>
      {/* Soft-blue dashboard hero */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          overflow: 'hidden',
          borderRadius: 3,
          border: `1px solid ${C.border}`,
          boxShadow: '0 4px 18px rgba(15,23,42,0.05)',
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
            borderBottom: '1px solid #bfdbfe',
            background:
              'linear-gradient(120deg, #eff6ff 0%, #f0f9ff 52%, #ffffff 100%)',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: -70,
              right: -38,
              width: 200,
              height: 200,
              borderRadius: '50%',
              bgcolor: 'rgba(37,99,235,0.08)',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              bottom: -65,
              right: { xs: 60, sm: 190 },
              width: 145,
              height: 145,
              borderRadius: '50%',
              bgcolor: 'rgba(14,165,233,0.08)',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              top: 20,
              right: { xs: 28, sm: 280 },
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '8px solid rgba(37,99,235,0.05)',
              pointerEvents: 'none',
            }}
          />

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
              src={user?.profile_photo || undefined}
              sx={{
                width: { xs: 52, sm: 60 },
                height: { xs: 52, sm: 60 },
                bgcolor: roleColor[user?.role ?? ''] ?? C.navy,
                color: '#fff',
                border: '3px solid #fff',
                boxShadow: '0 8px 22px rgba(37,99,235,0.18)',
                fontSize: '1.2rem',
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {user?.full_name?.[0]?.toUpperCase() || <PersonRoundedIcon />}
            </Avatar>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  color: C.blueDark,
                  fontSize: { xs: '0.64rem', sm: '0.7rem' },
                  fontWeight: 800,
                  letterSpacing: 1.25,
                  textTransform: 'uppercase',
                  mb: 0.35,
                }}
              >
                Welcome back
              </Typography>
              <Typography
                sx={{
                  color: C.navy,
                  fontWeight: 800,
                  fontSize: { xs: '1.25rem', sm: '1.55rem' },
                  lineHeight: 1.2,
                  overflowWrap: 'anywhere',
                }}
              >
                {user?.full_name || 'User'}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 0.8,
                  mt: 0.8,
                }}
              >
                <Chip
                  label={user?.role || 'user'}
                  size="small"
                  sx={{
                    height: 24,
                    bgcolor: '#dbeafe',
                    color: C.blueDark,
                    fontWeight: 800,
                    fontSize: '0.67rem',
                    textTransform: 'capitalize',
                    border: '1px solid #bfdbfe',
                  }}
                />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <AutoAwesomeRoundedIcon sx={{ color: '#d97706', fontSize: 15 }} />
                  <Typography sx={{ color: C.text2, fontSize: '0.76rem', fontWeight: 700 }}>
                    {user?.star_count ?? 0} stars earned
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>

          <Button
            component={RouterLink}
            to="/app/tickets"
            endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />}
            sx={{
              position: 'relative',
              zIndex: 1,
              alignSelf: { xs: 'stretch', sm: 'center' },
              minHeight: 44,
              px: 2.5,
              py: 1.05,
              borderRadius: 2,
              bgcolor: C.blue,
              color: '#fff',
              textTransform: 'none',
              fontSize: '0.84rem',
              fontWeight: 800,
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 22px rgba(37,99,235,0.20)',
              '&:hover': {
                bgcolor: C.blueDark,
                transform: 'translateY(-1px)',
                boxShadow: '0 12px 28px rgba(37,99,235,0.25)',
              },
            }}
          >
            View all tickets
          </Button>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            bgcolor: '#fff',
          }}
        >
          {dashboardStats.map((stat, index) => (
            <Box
              key={stat.label}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 1.1, sm: 1.4 },
                px: { xs: 1.4, sm: 2.3 },
                py: { xs: 1.35, sm: 1.8 },
                borderRight: {
                  xs: index % 2 === 0 ? `1px solid ${C.border}` : 'none',
                  md: index < 3 ? `1px solid ${C.border}` : 'none',
                },
                borderTop: {
                  xs: index > 1 ? `1px solid ${C.border}` : 'none',
                  md: 'none',
                },
              }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1.65,
                  bgcolor: stat.bg,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {stat.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    color: C.text4,
                    fontSize: { xs: '0.56rem', sm: '0.64rem' },
                    fontWeight: 800,
                    letterSpacing: 0.75,
                    textTransform: 'uppercase',
                    lineHeight: 1.3,
                  }}
                >
                  {stat.label}
                </Typography>
                <Typography
                  sx={{
                    color: C.text1,
                    fontSize: { xs: '1rem', sm: '1.28rem' },
                    fontWeight: 800,
                    lineHeight: 1.15,
                    mt: 0.15,
                  }}
                >
                  {ticketsLoading ? '—' : stat.value}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '330px minmax(0, 1fr)' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Account summary */}
          <Paper
            elevation={0}
            sx={{
              overflow: 'hidden',
              borderRadius: 3,
              border: `1px solid ${C.border}`,
              boxShadow: '0 3px 14px rgba(15,23,42,0.04)',
            }}
          >
            <Box sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${C.border}` }}>
              <SectionHeading
                icon={<PersonRoundedIcon sx={{ fontSize: 19 }} />}
                title="My account"
                subtitle="Your current activity summary"
              />
            </Box>

            <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Box
                sx={{
                  position: 'relative',
                  overflow: 'hidden',
                  borderRadius: 2.5,
                  p: 2.5,
                  border: '1px solid #bfdbfe',
                  background:
                    'linear-gradient(135deg, #eff6ff 0%, #f8fbff 55%, #ffffff 100%)',
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    top: -28,
                    right: -24,
                    width: 95,
                    height: 95,
                    borderRadius: '50%',
                    bgcolor: 'rgba(37,99,235,0.07)',
                  }}
                />

                <Typography
                  sx={{
                    color: C.text4,
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                  }}
                >
                  Total stars earned
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mt: 1 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      bgcolor: '#fef3c7',
                      color: '#d97706',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <EmojiEventsRoundedIcon sx={{ fontSize: 24 }} />
                  </Box>
                  <Typography sx={{ color: C.navy, fontSize: '2.3rem', fontWeight: 850, lineHeight: 1 }}>
                    {user?.star_count ?? 0}
                  </Typography>
                </Box>

                <Divider sx={{ my: 2, borderColor: '#dbeafe' }} />

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 1,
                  }}
                >
                  <Box>
                    <Typography sx={{ color: C.text4, fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7 }}>
                      Role
                    </Typography>
                    <Typography sx={{ color: C.text1, fontSize: '0.84rem', fontWeight: 750, textTransform: 'capitalize', mt: 0.3 }}>
                      {user?.role || '—'}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography sx={{ color: C.text4, fontSize: '0.62rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7 }}>
                      Tickets rated
                    </Typography>
                    <Typography sx={{ color: C.text1, fontSize: '0.84rem', fontWeight: 750, mt: 0.3 }}>
                      {user?.tickets_rated ?? 0}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Quick actions */}
          <Paper
            elevation={0}
            sx={{
              overflow: 'hidden',
              borderRadius: 3,
              border: `1px solid ${C.border}`,
              boxShadow: '0 3px 14px rgba(15,23,42,0.04)',
            }}
          >
            <Box sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${C.border}` }}>
              <SectionHeading
                icon={<TrendingUpRoundedIcon sx={{ fontSize: 19 }} />}
                title="Quick actions"
                subtitle="Common places you may need"
              />
            </Box>

            <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
              {quickActions.map(action => (
                <Button
                  key={action.path}
                  component={RouterLink}
                  to={action.path}
                  fullWidth
                  sx={{
                    minHeight: 58,
                    justifyContent: 'flex-start',
                    px: 1.25,
                    py: 1,
                    borderRadius: 2,
                    color: C.text2,
                    textTransform: 'none',
                    border: `1px solid ${C.border}`,
                    bgcolor: '#fff',
                    '&:hover': {
                      bgcolor: action.bg,
                      borderColor: `${action.color}45`,
                      transform: 'translateX(2px)',
                    },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', minWidth: 0 }}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: 1.6,
                        bgcolor: action.bg,
                        color: action.color,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {action.icon}
                    </Box>
                    <Box sx={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                      <Typography sx={{ color: C.text1, fontSize: '0.79rem', fontWeight: 800 }}>
                        {action.label}
                      </Typography>
                      <Typography sx={{ color: C.text4, fontSize: '0.66rem', mt: 0.15 }}>
                        {action.description}
                      </Typography>
                    </Box>
                    <ArrowForwardRoundedIcon sx={{ color: C.text4, fontSize: 18, flexShrink: 0 }} />
                  </Box>
                </Button>
              ))}
            </Box>
          </Paper>
        </Box>

        {/* Recent tickets */}
        <Paper
          elevation={0}
          sx={{
            overflow: 'hidden',
            borderRadius: 3,
            border: `1px solid ${C.border}`,
            boxShadow: '0 3px 14px rgba(15,23,42,0.04)',
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              px: { xs: 2, sm: 2.75 },
              py: 2,
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'space-between',
              gap: 1.5,
              borderBottom: `1px solid ${C.border}`,
              bgcolor: '#fff',
            }}
          >
            <SectionHeading
              icon={<ConfirmationNumberRoundedIcon sx={{ fontSize: 19 }} />}
              title="Recent tickets"
              subtitle={`Your latest ${Math.min(tickets.length, 5)} submissions`}
            />

            <Button
              component={RouterLink}
              to="/app/tickets"
              endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 17 }} />}
              sx={{
                alignSelf: { xs: 'stretch', sm: 'center' },
                minHeight: 38,
                px: 1.75,
                borderRadius: 1.75,
                color: C.blue,
                bgcolor: '#eff6ff',
                border: '1px solid #dbeafe',
                textTransform: 'none',
                fontSize: '0.78rem',
                fontWeight: 800,
                '&:hover': { bgcolor: '#dbeafe' },
              }}
            >
              See all tickets
            </Button>
          </Box>

          {ticketsLoading ? (
            <Box sx={{ p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {[1, 2, 3, 4].map(item => (
                <Box key={item} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Skeleton variant="rounded" width={5} height={78} sx={{ borderRadius: 4, flexShrink: 0 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Skeleton width="48%" height={24} />
                    <Skeleton width="72%" height={18} />
                    <Skeleton width="35%" height={18} />
                  </Box>
                </Box>
              ))}
            </Box>
          ) : tickets.length === 0 ? (
            <Box sx={{ py: { xs: 7, sm: 10 }, px: 2.5, textAlign: 'center' }}>
              <Box
                sx={{
                  width: 68,
                  height: 68,
                  borderRadius: '50%',
                  bgcolor: '#eff6ff',
                  color: C.blue,
                  display: 'grid',
                  placeItems: 'center',
                  mx: 'auto',
                  mb: 2,
                }}
              >
                <ConfirmationNumberRoundedIcon sx={{ fontSize: 34 }} />
              </Box>
              <Typography sx={{ color: C.text1, fontSize: '0.95rem', fontWeight: 800 }}>
                No tickets yet
              </Typography>
              <Typography sx={{ color: C.text4, fontSize: '0.78rem', lineHeight: 1.6, mt: 0.5, mb: 2.25 }}>
                Create your first service request and track its progress here.
              </Typography>
              <Button
                component={RouterLink}
                to="/app/tickets"
                variant="contained"
                disableElevation
                sx={{
                  minHeight: 42,
                  px: 2.5,
                  borderRadius: 2,
                  bgcolor: C.blue,
                  textTransform: 'none',
                  fontWeight: 800,
                  '&:hover': { bgcolor: C.blueDark },
                }}
              >
                Raise your first ticket
              </Button>
            </Box>
          ) : (
            <Box>
              {tickets.slice(0, 5).map((ticket, index) => {
                const status = getStatus(ticket.status)

                return (
                  <React.Fragment key={ticket.id}>
                    <Box
                      sx={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'stretch',
                        bgcolor: '#fff',
                        transition: 'background-color 0.16s ease',
                        '&:hover': { bgcolor: '#f8fbff' },
                      }}
                    >
                      <Box sx={{ width: 5, bgcolor: status.accent, flexShrink: 0 }} />

                      <Box
                        sx={{
                          flex: 1,
                          minWidth: 0,
                          px: { xs: 1.75, sm: 2.5 },
                          py: { xs: 1.6, sm: 1.85 },
                          display: 'flex',
                          flexDirection: { xs: 'column', md: 'row' },
                          alignItems: { xs: 'stretch', md: 'center' },
                          justifyContent: 'space-between',
                          gap: 1.25,
                        }}
                      >
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            sx={{
                              color: C.text1,
                              fontSize: { xs: '0.84rem', sm: '0.88rem' },
                              fontWeight: 800,
                              lineHeight: 1.4,
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {ticket.title}
                          </Typography>

                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: { xs: 1, sm: 1.5 },
                              mt: 0.65,
                            }}
                          >
                            <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.45, color: C.text3, fontSize: '0.71rem' }}>
                              <MiscellaneousServicesRoundedIcon sx={{ fontSize: 13, color: C.text4 }} />
                              {ticket.service_name || 'Service not specified'}
                            </Typography>

                            {ticket.area_name && (
                              <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.45, color: C.text3, fontSize: '0.71rem' }}>
                                <LocationOnRoundedIcon sx={{ fontSize: 13, color: C.text4 }} />
                                {ticket.area_name}
                              </Typography>
                            )}

                            {ticket.sla_deadline && (
                              <Typography
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 0.45,
                                  color: ticket.is_overdue ? '#dc2626' : C.text4,
                                  fontSize: '0.69rem',
                                  fontWeight: ticket.is_overdue ? 700 : 500,
                                }}
                              >
                                <AccessTimeRoundedIcon sx={{ fontSize: 13 }} />
                                {new Date(ticket.sla_deadline).toLocaleDateString()}
                              </Typography>
                            )}
                          </Box>
                        </Box>

                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 0.75,
                            flexShrink: 0,
                          }}
                        >
                          {ticket.is_overdue && (
                            <Chip
                              label="Overdue"
                              size="small"
                              sx={{
                                height: 24,
                                bgcolor: '#fee2e2',
                                color: '#b91c1c',
                                fontSize: '0.64rem',
                                fontWeight: 800,
                              }}
                            />
                          )}

                          <Box
                            sx={{
                              minHeight: 26,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.65,
                              px: 1.2,
                              py: 0.45,
                              borderRadius: 1.75,
                              bgcolor: status.bg,
                              border: `1px solid ${status.accent}25`,
                            }}
                          >
                            <FiberManualRecordRoundedIcon sx={{ fontSize: 8, color: status.accent }} />
                            <Typography
                              sx={{
                                color: status.color,
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                textTransform: 'capitalize',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {t(`tickets.${ticket.status}`, status.label)}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    </Box>

                    {index < Math.min(tickets.length, 5) - 1 && <Divider sx={{ ml: '5px' }} />}
                  </React.Fragment>
                )
              })}
            </Box>
          )}

          {tickets.length > 5 && (
            <Box sx={{ px: 2.5, py: 1.75, borderTop: `1px solid ${C.border}`, textAlign: 'center', bgcolor: C.surface }}>
              <Button
                component={RouterLink}
                to="/app/tickets"
                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                sx={{
                  color: C.blue,
                  textTransform: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  borderRadius: 1.75,
                  '&:hover': { bgcolor: '#eff6ff' },
                }}
              >
                Show all {tickets.length} tickets
              </Button>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  )
}
