import React from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { notificationsApi } from '../../api/notifications'
import { acceptChallenge, declineChallenge } from '../../api/games'
import type { Notification } from '../../types'
import { PageBackButton } from '../../components/ui/PageBackButton'

import {
  Box,
  Typography,
  Paper,
  Button,
  FormControlLabel,
  Switch,
  CircularProgress,
  Skeleton,
  IconButton,
  Chip,
  Tooltip,
  Grow,
} from '@mui/material'

import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded'
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded'
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded'
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined'
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded'
import HighlightOffRoundedIcon from '@mui/icons-material/HighlightOffRounded'
import SportsKabaddiRoundedIcon from '@mui/icons-material/SportsKabaddi'
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded'

const C = {
  blue: '#2563eb',
  blueDark: '#1d4ed8',
  sky: '#0ea5e9',
  navy: '#1e293b',
  text: '#475569',
  muted: '#94a3b8',
  border: '#e2e8f0',
  surface: '#f8fafc',
  paleBlue: '#eff6ff',
  paleSky: '#f0f9ff',
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

const NotificationSkeleton = () => (
  <Paper
    elevation={0}
    sx={{
      overflow: 'hidden',
      borderRadius: 3,
      border: `1px solid ${C.border}`,
      bgcolor: '#fff',
      display: 'flex',
    }}
  >
    <Box sx={{ width: 4, bgcolor: '#dbeafe', flexShrink: 0 }} />
    <Box
      sx={{
        display: 'flex',
        gap: { xs: 1.5, sm: 2 },
        p: { xs: 2, sm: 2.5 },
        flex: 1,
      }}
    >
      <Skeleton variant="rounded" width={44} height={44} sx={{ borderRadius: 2 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Skeleton variant="text" width="42%" height={22} />
        <Skeleton variant="text" width="88%" height={18} />
        <Skeleton variant="text" width="62%" height={18} />
        <Skeleton variant="text" width="24%" height={15} sx={{ mt: 0.75 }} />
      </Box>
    </Box>
  </Paper>
)

interface CardProps {
  n: Notification
  onMarkRead: (id: number) => void
  isPending: boolean
  onChallengeRespond: (challengeId: number, decision: 'accept' | 'decline') => void
  challengeBusyId: number | null
}

const NotificationCard: React.FC<CardProps> = ({ n, onMarkRead, isPending, onChallengeRespond, challengeBusyId }) => {
  const isUnread = !n.is_read
  // "New Team Challenge" notifications carry the challenge id + the
  // opponent's current response, so Accept/Reject can happen right here —
  // it's only actionable while nobody (this device or another) has
  // responded yet.
  const isChallengeRequest = n.notification_type === 'event_challenge_request' && !!n.challenge_request
  const isChallengeActionable = isChallengeRequest && (n.challenge_opponent_status ?? 'pending') === 'pending'
  const isChallengeBusy = challengeBusyId === n.challenge_request

  return (
    <Paper
      elevation={0}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 3,
        border: '1px solid',
        borderColor: isUnread ? '#bfdbfe' : C.border,
        bgcolor: isUnread ? '#fbfdff' : '#fff',
        display: 'flex',
        alignItems: 'stretch',
        boxShadow: isUnread
          ? '0 6px 22px rgba(37,99,235,.08)'
          : '0 2px 10px rgba(15,23,42,.04)',
        transition: 'transform .2s ease, box-shadow .2s ease, border-color .2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          borderColor: isUnread ? '#93c5fd' : '#cbd5e1',
          boxShadow: isUnread
            ? '0 12px 30px rgba(37,99,235,.12)'
            : '0 10px 26px rgba(15,23,42,.08)',
        },
      }}
    >
      <Box
        sx={{
          width: 4,
          flexShrink: 0,
          background: isUnread
            ? 'linear-gradient(180deg, #2563eb 0%, #0ea5e9 100%)'
            : '#e2e8f0',
        }}
      />

      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: { xs: 1.5, sm: 2 },
          p: { xs: 1.75, sm: 2.25 },
          flex: 1,
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            width: { xs: 40, sm: 46 },
            height: { xs: 40, sm: 46 },
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            bgcolor: isUnread ? '#dbeafe' : '#f1f5f9',
            border: `1px solid ${isUnread ? '#bfdbfe' : '#e2e8f0'}`,
          }}
        >
          {isChallengeRequest ? (
            <SportsKabaddiRoundedIcon
              sx={{ fontSize: { xs: 19, sm: 21 }, color: isUnread ? C.blue : C.muted }}
            />
          ) : (
            <NotificationsActiveRoundedIcon
              sx={{
                fontSize: { xs: 19, sm: 21 },
                color: isUnread ? C.blue : C.muted,
              }}
            />
          )}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.8,
              flexWrap: 'wrap',
              mb: 0.45,
            }}
          >
            <Typography
              sx={{
                color: C.navy,
                fontWeight: 800,
                fontSize: { xs: '0.84rem', sm: '0.9rem' },
                lineHeight: 1.4,
                overflowWrap: 'anywhere',
              }}
            >
              {n.title}
            </Typography>

            {isUnread && (
              <Chip
                label="New"
                size="small"
                sx={{
                  height: 20,
                  bgcolor: '#dbeafe',
                  color: C.blueDark,
                  border: '1px solid #bfdbfe',
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  '& .MuiChip-label': { px: 0.9 },
                }}
              />
            )}
          </Box>

          <Typography
            sx={{
              color: C.text,
              fontSize: { xs: '0.78rem', sm: '0.83rem' },
              lineHeight: 1.65,
              overflowWrap: 'anywhere',
              // Team-invite messages (and similar) are composed as
              // multiple sentences separated by newlines on the backend —
              // preserve those line breaks instead of collapsing them.
              whiteSpace: 'pre-line',
            }}
          >
            {n.message}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
              mt: 1.15,
            }}
          >
            {n.ticket_title && (
              <Chip
                icon={<ConfirmationNumberOutlinedIcon sx={{ fontSize: '13px !important' }} />}
                label={n.ticket_title}
                size="small"
                sx={{
                  maxWidth: { xs: '100%', sm: 300 },
                  height: 24,
                  bgcolor: C.paleSky,
                  color: '#0369a1',
                  border: '1px solid #bae6fd',
                  borderRadius: 1.5,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  '& .MuiChip-icon': { color: C.sky, ml: 0.75 },
                  '& .MuiChip-label': {
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  },
                }}
              />
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.45 }}>
              <AccessTimeRoundedIcon sx={{ fontSize: 13, color: C.muted }} />
              <Typography sx={{ color: C.muted, fontSize: '0.7rem', fontWeight: 600 }}>
                {timeAgo(n.created_at)}
              </Typography>
            </Box>
          </Box>

          {isChallengeRequest && (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.4 }}>
              {isChallengeActionable ? (
                <>
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    disabled={isChallengeBusy}
                    onClick={() => onChallengeRespond(n.challenge_request as number, 'accept')}
                    startIcon={isChallengeBusy ? <CircularProgress size={13} color="inherit" /> : <CheckCircleOutlineRoundedIcon sx={{ fontSize: '16px !important' }} />}
                    sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 1.75, minHeight: 34 }}
                  >
                    Accept
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    disabled={isChallengeBusy}
                    onClick={() => onChallengeRespond(n.challenge_request as number, 'decline')}
                    startIcon={<HighlightOffRoundedIcon sx={{ fontSize: '16px !important' }} />}
                    sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 1.75, minHeight: 34 }}
                  >
                    Reject
                  </Button>
                </>
              ) : (
                <Chip
                  size="small"
                  label={
                    n.challenge_opponent_status === 'accepted' ? 'You accepted this challenge'
                    : n.challenge_opponent_status === 'declined' ? 'You rejected this challenge'
                    : 'Already responded'
                  }
                  sx={{ height: 24, bgcolor: '#f1f5f9', color: '#475569', fontWeight: 700, fontSize: '0.7rem' }}
                />
              )}
            </Box>
          )}

          {isUnread && (
            <Button
              size="small"
              onClick={() => onMarkRead(n.id)}
              disabled={isPending}
              startIcon={
                isPending ? (
                  <CircularProgress size={13} color="inherit" />
                ) : (
                  <CheckCircleOutlineRoundedIcon sx={{ fontSize: '16px !important' }} />
                )
              }
              sx={{
                display: { xs: 'inline-flex', sm: 'none' },
                mt: 1.4,
                minHeight: 36,
                px: 1.5,
                borderRadius: 1.75,
                bgcolor: C.paleBlue,
                color: C.blueDark,
                border: '1px solid #bfdbfe',
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'none',
                '&:hover': { bgcolor: '#dbeafe', borderColor: '#93c5fd' },
              }}
            >
              Mark as read
            </Button>
          )}
        </Box>

        {isUnread && (
          <Tooltip title="Mark as read" placement="left" arrow>
            <IconButton
              size="small"
              onClick={() => onMarkRead(n.id)}
              disabled={isPending}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                alignSelf: 'center',
                flexShrink: 0,
                width: 38,
                height: 38,
                color: C.blue,
                bgcolor: C.paleBlue,
                border: '1px solid #bfdbfe',
                borderRadius: 2,
                '&:hover': { bgcolor: '#dbeafe', borderColor: '#93c5fd' },
              }}
            >
              {isPending ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <CheckCircleOutlineRoundedIcon sx={{ fontSize: 19 }} />
              )}
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Paper>
  )
}

export const NotificationsPage: React.FC = () => {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [challengeBusyId, setChallengeBusyId] = React.useState<number | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', unreadOnly],
    queryFn: () => notificationsApi.list(unreadOnly).then(r => r.data),
  })

  const markRead = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const handleChallengeRespond = async (challengeId: number, decision: 'accept' | 'decline') => {
    let reason = ''
    if (decision === 'decline') {
      reason = window.prompt('Reason for rejecting this challenge (required):') || ''
      if (!reason.trim()) return
    }
    setChallengeBusyId(challengeId)
    try {
      if (decision === 'accept') {
        await acceptChallenge(challengeId)
        toast.success('Challenge accepted — waiting for admin approval to schedule the match.')
      } else {
        await declineChallenge(challengeId, reason.trim())
        toast.success('Challenge rejected.')
      }
      qc.invalidateQueries({ queryKey: ['notifications'] })
      qc.invalidateQueries({ queryKey: ['unread-count'] })
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not respond to the challenge.')
    } finally {
      setChallengeBusyId(null)
    }
  }

  const notifications: Notification[] = data?.results ?? data ?? []
  const unreadCount = notifications.filter(n => !n.is_read).length
  const readCount = notifications.length - unreadCount

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Hero */}
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 3,
          border: '1px solid #bfdbfe',
          background: 'linear-gradient(120deg, #eff6ff 0%, #f0f9ff 52%, #ffffff 100%)',
          boxShadow: '0 10px 30px rgba(37,99,235,.09)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: -70,
            right: -35,
            width: 190,
            height: 190,
            borderRadius: '50%',
            bgcolor: 'rgba(37,99,235,.08)',
            pointerEvents: 'none',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -60,
            right: { xs: 55, sm: 220 },
            width: 135,
            height: 135,
            borderRadius: '50%',
            bgcolor: 'rgba(14,165,233,.08)',
            pointerEvents: 'none',
          }}
        />

        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            px: { xs: 2, sm: 3, md: 3.5 },
            pt: { xs: 2.25, sm: 2.75 },
            pb: { xs: 2, sm: 2.4 },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.6, minWidth: 0 }}>
              <Box
                sx={{
                  width: { xs: 48, sm: 54 },
                  height: { xs: 48, sm: 54 },
                  borderRadius: 2.25,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  background: 'linear-gradient(145deg, #2563eb, #0ea5e9)',
                  color: '#fff',
                  border: '3px solid rgba(255,255,255,.9)',
                  boxShadow: '0 8px 22px rgba(37,99,235,.20)',
                }}
              >
                <NotificationsActiveRoundedIcon sx={{ fontSize: { xs: 23, sm: 26 } }} />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    color: C.blueDark,
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    letterSpacing: 1.2,
                    textTransform: 'uppercase',
                    mb: 0.3,
                  }}
                >
                  Activity centre
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <PageBackButton to="/app/dashboard" />
                  <Typography
                    sx={{
                      color: C.navy,
                      fontWeight: 800,
                      fontSize: { xs: '1.2rem', sm: '1.45rem' },
                      lineHeight: 1.25,
                    }}
                  >
                    {t('notifications.title', 'Notifications')}
                  </Typography>
                </Box>
                <Typography
                  sx={{
                    color: '#64748b',
                    fontSize: { xs: '0.76rem', sm: '0.82rem' },
                    lineHeight: 1.55,
                    mt: 0.45,
                    maxWidth: 560,
                  }}
                >
                  Stay updated on tickets, approvals, work activity and other important actions.
                </Typography>
              </Box>
            </Box>

            <Button
              variant="contained"
              onClick={() => markAll.mutate()}
              disabled={markAll.isPending || unreadCount === 0}
              startIcon={
                markAll.isPending ? (
                  <CircularProgress size={15} color="inherit" />
                ) : (
                  <DoneAllRoundedIcon sx={{ fontSize: '18px !important' }} />
                )
              }
              sx={{
                alignSelf: { xs: 'stretch', sm: 'center' },
                minHeight: 42,
                px: 2.25,
                borderRadius: 2,
                bgcolor: C.blue,
                color: '#fff',
                textTransform: 'none',
                fontSize: '0.8rem',
                fontWeight: 800,
                boxShadow: '0 8px 20px rgba(37,99,235,.20)',
                '&:hover': {
                  bgcolor: C.blueDark,
                  boxShadow: '0 10px 24px rgba(37,99,235,.26)',
                },
                '&.Mui-disabled': {
                  bgcolor: '#dbeafe',
                  color: '#93a7c7',
                },
              }}
            >
              {t('notifications.markAllRead', 'Mark all read')}
            </Button>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: { xs: 0.8, sm: 1.2 },
              mt: 2.25,
            }}
          >
            {[
              { label: 'Total', value: notifications.length, color: C.navy, bg: '#fff' },
              { label: 'Unread', value: unreadCount, color: C.blueDark, bg: '#eff6ff' },
              { label: 'Read', value: readCount, color: '#0f766e', bg: '#f0fdfa' },
            ].map(stat => (
              <Box
                key={stat.label}
                sx={{
                  minWidth: 0,
                  px: { xs: 1, sm: 1.5 },
                  py: { xs: 1, sm: 1.25 },
                  borderRadius: 2,
                  bgcolor: stat.bg,
                  border: '1px solid rgba(148,163,184,.22)',
                  boxShadow: '0 2px 8px rgba(15,23,42,.03)',
                }}
              >
                <Typography
                  sx={{
                    color: '#94a3b8',
                    fontSize: { xs: '0.58rem', sm: '0.66rem' },
                    fontWeight: 800,
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                  }}
                >
                  {stat.label}
                </Typography>
                <Typography
                  sx={{
                    color: stat.color,
                    fontSize: { xs: '1rem', sm: '1.28rem' },
                    fontWeight: 800,
                    lineHeight: 1.15,
                    mt: 0.25,
                  }}
                >
                  {stat.value}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Paper>

      {/* Feed toolbar */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.4, sm: 1.7 },
          borderRadius: 2.5,
          border: `1px solid ${C.border}`,
          bgcolor: '#fff',
          boxShadow: '0 2px 10px rgba(15,23,42,.04)',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography sx={{ color: C.navy, fontSize: '0.88rem', fontWeight: 800 }}>
            Notification feed
          </Typography>
          <Typography sx={{ color: C.muted, fontSize: '0.72rem', mt: 0.2 }}>
            {unreadOnly ? 'Showing unread activity only' : 'Showing all recent activity'}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: { xs: 'space-between', sm: 'flex-end' },
            gap: 1.2,
            px: 1.2,
            py: 0.45,
            borderRadius: 2,
            bgcolor: unreadOnly ? C.paleBlue : C.surface,
            border: `1px solid ${unreadOnly ? '#bfdbfe' : C.border}`,
          }}
        >
          <FormControlLabel
            sx={{ m: 0, gap: 0.25 }}
            control={
              <Switch
                checked={unreadOnly}
                onChange={e => setUnreadOnly(e.target.checked)}
                size="small"
                sx={{
                  '& .MuiSwitch-switchBase.Mui-checked': { color: C.blue },
                  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                    bgcolor: '#93c5fd',
                  },
                }}
              />
            }
            label={
              <Typography sx={{ color: C.text, fontWeight: 700, fontSize: '0.76rem' }}>
                {t('notifications.unread', 'Unread only')}
              </Typography>
            }
          />

          <Chip
            label={unreadOnly ? unreadCount : notifications.length}
            size="small"
            sx={{
              height: 22,
              minWidth: 28,
              bgcolor: unreadOnly ? '#dbeafe' : '#fff',
              color: unreadOnly ? C.blueDark : C.text,
              border: `1px solid ${unreadOnly ? '#bfdbfe' : C.border}`,
              fontWeight: 800,
              fontSize: '0.68rem',
            }}
          />
        </Box>
      </Paper>

      {/* Feed */}
      {isLoading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
          {[1, 2, 3].map(i => (
            <NotificationSkeleton key={i} />
          ))}
        </Box>
      ) : notifications.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            position: 'relative',
            overflow: 'hidden',
            textAlign: 'center',
            py: { xs: 7, sm: 9 },
            px: 2,
            borderRadius: 3,
            border: '1px dashed #bfdbfe',
            bgcolor: '#fbfdff',
          }}
        >
          <Box
            sx={{
              width: 74,
              height: 74,
              borderRadius: 3,
              bgcolor: C.paleBlue,
              border: '1px solid #dbeafe',
              display: 'grid',
              placeItems: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <NotificationsNoneRoundedIcon sx={{ fontSize: 36, color: '#93c5fd' }} />
          </Box>

          <Typography sx={{ color: C.navy, fontWeight: 800, fontSize: '0.95rem' }}>
            {unreadOnly
              ? 'No unread notifications'
              : t('notifications.noNotifications', 'All caught up!')}
          </Typography>
          <Typography
            sx={{
              color: C.muted,
              fontSize: '0.78rem',
              lineHeight: 1.6,
              maxWidth: 340,
              mx: 'auto',
              mt: 0.6,
            }}
          >
            {unreadOnly
              ? 'You have reviewed everything. Turn off the filter to see your notification history.'
              : 'New ticket, approval and work updates will appear here when they arrive.'}
          </Typography>

          {unreadOnly && (
            <Button
              onClick={() => setUnreadOnly(false)}
              sx={{
                mt: 2,
                px: 2,
                minHeight: 38,
                borderRadius: 2,
                bgcolor: C.paleBlue,
                color: C.blueDark,
                border: '1px solid #bfdbfe',
                textTransform: 'none',
                fontSize: '0.76rem',
                fontWeight: 800,
                '&:hover': { bgcolor: '#dbeafe' },
              }}
            >
              Show all notifications
            </Button>
          )}
        </Paper>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
          {notifications.map((n, i) => (
            <Grow in key={n.id} timeout={150 + i * 40}>
              <div>
                <NotificationCard
                  n={n}
                  onMarkRead={id => markRead.mutate(id)}
                  isPending={markRead.isPending}
                  onChallengeRespond={handleChallengeRespond}
                  challengeBusyId={challengeBusyId}
                />
              </div>
            </Grow>
          ))}
        </Box>
      )}
    </Box>
  )
}
