import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { referralsApi } from '../../api/referrals';
import { useAuthStore } from '../../store/authStore';
import type { ReferralRequest } from '../../types';
import { PageBackButton } from '../../components/ui/PageBackButton'

import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Paper,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded';
import ShareRoundedIcon from '@mui/icons-material/ShareRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';

const C = {
  violet: '#7c3aed',
  violetDark: '#6d28d9',
  indigo: '#4f46e5',
  lavender: '#f5f3ff',
  lavenderSoft: '#faf5ff',
  dark: '#0f172a',
  text1: '#1e293b',
  text2: '#475569',
  text3: '#64748b',
  text4: '#94a3b8',
  border: '#e2e8f0',
  surface: '#f8fafc',
};

const STATUS: Record<string, { color: string; bg: string; border: string; accent: string }> = {
  pending: {
    color: '#a16207',
    bg: '#fefce8',
    border: '#fde68a',
    accent: '#eab308',
  },
  approved: {
    color: '#15803d',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    accent: '#22c55e',
  },
  rejected: {
    color: '#b91c1c',
    bg: '#fef2f2',
    border: '#fecaca',
    accent: '#ef4444',
  },
};

const getStatusStyle = (status: string) =>
  STATUS[status] ?? {
    color: C.text3,
    bg: '#f1f5f9',
    border: C.border,
    accent: C.text4,
  };

const getInitials = (name?: string) => {
  if (!name) return 'R';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: string;
  iconBg: string;
  helper: string;
}> = ({ icon, label, value, accent, iconBg, helper }) => (
  <Paper
    elevation={0}
    sx={{
      p: { xs: 1.75, sm: 2.25 },
      borderRadius: 3,
      border: `1px solid ${C.border}`,
      bgcolor: '#fff',
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      minWidth: 0,
      transition: 'transform .2s ease, box-shadow .2s ease, border-color .2s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        borderColor: `${accent}55`,
        boxShadow: `0 10px 28px ${accent}16`,
      },
    }}
  >
    <Box
      sx={{
        width: { xs: 42, sm: 48 },
        height: { xs: 42, sm: 48 },
        borderRadius: 2.25,
        bgcolor: iconBg,
        color: accent,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      {icon}
    </Box>

    <Box sx={{ minWidth: 0 }}>
      <Typography
        sx={{
          color: C.text4,
          fontSize: '0.66rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: 0.85,
        }}
      >
        {label}
      </Typography>
      <Typography sx={{ color: C.text1, fontSize: { xs: '1.3rem', sm: '1.55rem' }, fontWeight: 850, lineHeight: 1.15 }}>
        {value}
      </Typography>
      <Typography sx={{ color: C.text3, fontSize: '0.68rem', mt: 0.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {helper}
      </Typography>
    </Box>
  </Paper>
);

export const ReferralsPage: React.FC = () => {
  const { t } = useTranslation();
  const user = useAuthStore(state => state.user);
  const qc = useQueryClient();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [approveModal, setApproveModal] = useState<ReferralRequest | null>(null);
  const [rejectModal, setRejectModal] = useState<ReferralRequest | null>(null);
  const [intendedRole, setIntendedRole] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');

  const { data: linkData } = useQuery({
    queryKey: ['my-referral-link'],
    queryFn: () => referralsApi.getMyLink().then(response => response.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['my-referral-requests'],
    queryFn: () => referralsApi.getRequests().then(response => response.data),
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: string }) => referralsApi.approveRequest(id, role),
    onSuccess: response => {
      toast.success(`Approved! Referral code: ${response.data.referral_code}`);
      qc.invalidateQueries({ queryKey: ['my-referral-requests'] });
      setApproveModal(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.detail || 'Error'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => referralsApi.rejectRequest(id, reason),
    onSuccess: () => {
      toast.success('Request rejected');
      qc.invalidateQueries({ queryKey: ['my-referral-requests'] });
      setRejectModal(null);
    },
    onError: (error: any) => toast.error(error.response?.data?.detail || 'Error'),
  });

  const copyLink = () => {
    if (linkData?.referral_link) {
      navigator.clipboard.writeText(linkData.referral_link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const allRequests: ReferralRequest[] = data?.results ?? data ?? [];
  const filtered = statusFilter === 'all'
    ? allRequests
    : allRequests.filter(request => request.status === statusFilter);

  const pendingCount = allRequests.filter(request => request.status === 'pending').length;
  const approvedCount = allRequests.filter(request => request.status === 'approved').length;
  const rejectedCount = allRequests.filter(request => request.status === 'rejected').length;

  const allowedRoles = user?.role === 'leader'
    ? [
        { value: 'member', label: 'Member' },
        { value: 'beneficiary', label: 'Beneficiary' },
      ]
    : [{ value: 'beneficiary', label: 'Beneficiary' }];

  const tabs = [
    { value: 'pending', label: 'Pending', count: pendingCount },
    { value: 'approved', label: 'Approved', count: approvedCount },
    { value: 'rejected', label: 'Rejected', count: rejectedCount },
    { value: 'all', label: 'All', count: allRequests.length },
  ];

  return (
    <Box>
      {/* Page hero */}
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          mb: 3,
          px: { xs: 2.25, sm: 3.5, md: 4 },
          py: { xs: 2.5, sm: 3.25 },
          borderRadius: 3,
          border: '1px solid #ddd6fe',
          background: 'linear-gradient(120deg, #f5f3ff 0%, #faf5ff 52%, #ffffff 100%)',
          boxShadow: '0 10px 30px rgba(124,58,237,.10)',
        }}
      >
        <Box sx={{ position: 'absolute', top: -70, right: -38, width: 190, height: 190, borderRadius: '50%', bgcolor: 'rgba(139,92,246,.10)' }} />
        <Box sx={{ position: 'absolute', bottom: -70, right: { xs: 55, sm: 190 }, width: 145, height: 145, borderRadius: '50%', bgcolor: 'rgba(99,102,241,.09)' }} />

        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
          <PageBackButton to="/app/dashboard" />
          <Avatar
            sx={{
              width: { xs: 48, sm: 56 },
              height: { xs: 48, sm: 56 },
              background: 'linear-gradient(145deg, #7c3aed, #4f46e5)',
              color: '#fff',
              border: '3px solid rgba(255,255,255,.9)',
              boxShadow: '0 8px 22px rgba(124,58,237,.20)',
            }}
          >
            <PersonAddAlt1RoundedIcon sx={{ fontSize: { xs: 24, sm: 28 } }} />
          </Avatar>

          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ color: C.violetDark, fontSize: '0.68rem', fontWeight: 850, letterSpacing: 1.25, textTransform: 'uppercase' }}>
              Grow your service community
            </Typography>
            <Typography sx={{ color: C.text1, fontSize: { xs: '1.28rem', sm: '1.55rem' }, fontWeight: 850, lineHeight: 1.2, mt: 0.3 }}>
              {t('referrals.title', 'Referrals')}
            </Typography>
            <Typography sx={{ color: C.text3, fontSize: { xs: '0.76rem', sm: '0.84rem' }, lineHeight: 1.55, mt: 0.55, maxWidth: 620 }}>
              Share your personal link, review new registrations and securely assign the right account role.
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Link and guidance */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.65fr) minmax(280px, .75fr)' }, gap: 2.5, mb: 3 }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2.75 },
            borderRadius: 3,
            border: `1px solid ${C.border}`,
            bgcolor: '#fff',
            boxShadow: '0 4px 18px rgba(15,23,42,.04)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, mb: 2.25 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: '#ede9fe', color: C.violetDark, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <LinkRoundedIcon sx={{ fontSize: 21 }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ color: C.text1, fontSize: '0.95rem', fontWeight: 800 }}>My referral link</Typography>
                <Typography sx={{ color: C.text4, fontSize: '0.72rem', mt: 0.15 }}>Share this unique link with the people you want to invite</Typography>
              </Box>
            </Box>

            <Chip
              icon={<ShieldRoundedIcon sx={{ fontSize: '15px !important' }} />}
              label="Personal"
              size="small"
              sx={{ bgcolor: C.lavender, color: C.violetDark, border: '1px solid #ddd6fe', fontWeight: 750, fontSize: '0.65rem', flexShrink: 0 }}
            />
          </Box>

          {linkData?.referral_link ? (
            <>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'stretch', sm: 'center' },
                  gap: 1.25,
                  p: 1.25,
                  borderRadius: 2.5,
                  bgcolor: C.surface,
                  border: `1px solid ${C.border}`,
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0, px: { xs: 0.5, sm: 1 } }}>
                  <Typography
                    sx={{
                      color: C.text2,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                      fontSize: '0.78rem',
                      lineHeight: 1.5,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {linkData.referral_link}
                  </Typography>
                </Box>

                <Tooltip title={copied ? 'Link copied' : 'Copy referral link'} arrow>
                  <Button
                    onClick={copyLink}
                    startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                    sx={{
                      minHeight: 42,
                      px: 2,
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 800,
                      color: copied ? '#166534' : '#fff',
                      bgcolor: copied ? '#dcfce7' : C.violet,
                      border: copied ? '1px solid #bbf7d0' : '1px solid transparent',
                      boxShadow: copied ? 'none' : '0 8px 18px rgba(124,58,237,.18)',
                      '&:hover': {
                        bgcolor: copied ? '#dcfce7' : C.violetDark,
                        boxShadow: copied ? 'none' : '0 10px 22px rgba(124,58,237,.24)',
                      },
                    }}
                  >
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </Tooltip>
              </Box>

              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', gap: 1.25, mt: 1.75 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0 }}>
                  <GroupsRoundedIcon sx={{ color: C.text4, fontSize: 17 }} />
                  <Typography sx={{ color: C.text3, fontSize: '0.75rem' }}>
                    Can refer:{' '}
                    <Box component="span" sx={{ color: C.text1, fontWeight: 750, textTransform: 'capitalize' }}>
                      {linkData.allowed_roles?.join(', ')}
                    </Box>
                  </Typography>
                </Box>

                <Typography sx={{ color: C.text4, fontSize: '0.72rem', lineHeight: 1.45 }}>
                  New registrations appear below for your review.
                </Typography>
              </Box>
            </>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Skeleton variant="rounded" height={54} sx={{ borderRadius: 2.5 }} />
              <Skeleton width="45%" height={20} />
            </Box>
          )}
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2.5 },
            borderRadius: 3,
            border: '1px solid #ddd6fe',
            background: 'linear-gradient(145deg, #f5f3ff, #ffffff)',
            boxShadow: '0 4px 18px rgba(124,58,237,.05)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.75 }}>
            <ShareRoundedIcon sx={{ color: C.violet, fontSize: 20 }} />
            <Typography sx={{ color: C.text1, fontSize: '0.9rem', fontWeight: 800 }}>How referrals work</Typography>
          </Box>

          {[
            ['1', 'Share your unique link'],
            ['2', 'The person completes registration'],
            ['3', 'Review and assign their account role'],
          ].map(([step, label], index) => (
            <Box key={step} sx={{ display: 'flex', gap: 1.2, position: 'relative', pb: index < 2 ? 1.65 : 0 }}>
              {index < 2 && (
                <Box sx={{ position: 'absolute', left: 13, top: 27, bottom: 0, width: 1.5, bgcolor: '#ddd6fe' }} />
              )}
              <Box sx={{ width: 27, height: 27, borderRadius: '50%', bgcolor: '#ede9fe', color: C.violetDark, display: 'grid', placeItems: 'center', fontSize: '0.68rem', fontWeight: 850, flexShrink: 0 }}>
                {step}
              </Box>
              <Typography sx={{ color: C.text2, fontSize: '0.76rem', fontWeight: 650, lineHeight: 1.45, pt: 0.35 }}>
                {label}
              </Typography>
            </Box>
          ))}
        </Paper>
      </Box>

      {/* Statistics */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 2, mb: 3.5 }}>
        <StatCard
          icon={<AccessTimeRoundedIcon sx={{ fontSize: 22 }} />}
          label="Pending approval"
          value={pendingCount}
          accent="#d97706"
          iconBg="#fffbeb"
          helper="Waiting for your review"
        />
        <StatCard
          icon={<VerifiedRoundedIcon sx={{ fontSize: 22 }} />}
          label="Approved"
          value={approvedCount}
          accent="#16a34a"
          iconBg="#f0fdf4"
          helper="Accounts successfully created"
        />
        <StatCard
          icon={<GroupsRoundedIcon sx={{ fontSize: 22 }} />}
          label="Total referred"
          value={allRequests.length}
          accent={C.indigo}
          iconBg="#eef2ff"
          helper="All registration requests"
        />
      </Box>

      {/* Requests heading and tabs */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: `1px solid ${C.border}`,
          bgcolor: '#fff',
          overflow: 'hidden',
          boxShadow: '0 4px 18px rgba(15,23,42,.04)',
        }}
      >
        <Box
          sx={{
            px: { xs: 1.75, sm: 2.5 },
            py: 2,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'stretch', md: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <Box>
            <Typography sx={{ color: C.text1, fontSize: '0.96rem', fontWeight: 800 }}>Referral requests</Typography>
            <Typography sx={{ color: C.text4, fontSize: '0.72rem', mt: 0.2 }}>
              Review registrations and manage their access status.
            </Typography>
          </Box>

          <Box
            sx={{
              width: { xs: '100%', md: 'auto' },
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              p: 0.5,
              gap: 0.4,
              borderRadius: 2.25,
              bgcolor: '#f1f5f9',
              overflowX: 'auto',
            }}
          >
            {tabs.map(tab => {
              const active = statusFilter === tab.value;
              return (
                <Button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  sx={{
                    minWidth: { xs: 72, sm: 86 },
                    minHeight: 36,
                    px: { xs: 0.8, sm: 1.35 },
                    borderRadius: 1.75,
                    textTransform: 'none',
                    color: active ? C.violetDark : C.text3,
                    bgcolor: active ? '#fff' : 'transparent',
                    fontSize: { xs: '0.68rem', sm: '0.75rem' },
                    fontWeight: active ? 800 : 650,
                    boxShadow: active ? '0 2px 7px rgba(15,23,42,.08)' : 'none',
                    '&:hover': { bgcolor: active ? '#fff' : 'rgba(255,255,255,.55)' },
                  }}
                >
                  {tab.label}
                  <Box
                    component="span"
                    sx={{
                      ml: 0.65,
                      minWidth: 19,
                      height: 19,
                      px: 0.5,
                      borderRadius: 10,
                      display: 'inline-grid',
                      placeItems: 'center',
                      bgcolor: active ? '#ede9fe' : '#e2e8f0',
                      color: active ? C.violetDark : C.text3,
                      fontSize: '0.62rem',
                      fontWeight: 850,
                    }}
                  >
                    {tab.count}
                  </Box>
                </Button>
              );
            })}
          </Box>
        </Box>

        <Box sx={{ p: { xs: 1.5, sm: 2.25 } }}>
          {isLoading ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {[1, 2, 3].map(item => (
                <Skeleton key={item} variant="rounded" height={118} sx={{ borderRadius: 3 }} />
              ))}
            </Box>
          ) : filtered.length === 0 ? (
            <Box sx={{ textAlign: 'center', px: 2, py: { xs: 6, sm: 8 } }}>
              <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: C.lavender, color: C.violet, display: 'grid', placeItems: 'center', mx: 'auto', mb: 1.75 }}>
                <GroupsRoundedIcon sx={{ fontSize: 31 }} />
              </Box>
              <Typography sx={{ color: C.text1, fontSize: '0.92rem', fontWeight: 800 }}>
                {statusFilter === 'pending' ? 'No pending requests' : 'No referral requests found'}
              </Typography>
              <Typography sx={{ color: C.text4, fontSize: '0.76rem', mt: 0.55, maxWidth: 420, mx: 'auto', lineHeight: 1.55 }}>
                {statusFilter === 'pending'
                  ? 'Share your referral link. New registrations that need your review will appear here.'
                  : t('common.noData', 'No referral requests found for this status.')}
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {filtered.map(request => {
                const statusStyle = getStatusStyle(request.status);
                const isPending = request.status === 'pending';

                return (
                  <Paper
                    key={request.id}
                    elevation={0}
                    sx={{
                      position: 'relative',
                      overflow: 'hidden',
                      borderRadius: 3,
                      border: `1px solid ${statusStyle.border}`,
                      bgcolor: '#fff',
                      transition: 'transform .18s ease, box-shadow .18s ease',
                      '&:hover': {
                        transform: 'translateY(-1px)',
                        boxShadow: '0 10px 28px rgba(15,23,42,.07)',
                      },
                    }}
                  >
                    <Box sx={{ position: 'absolute', inset: '0 auto 0 0', width: 4, bgcolor: statusStyle.accent }} />

                    <Box
                      sx={{
                        p: { xs: 1.75, sm: 2.25 },
                        pl: { xs: 2.1, sm: 2.6 },
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        alignItems: { xs: 'stretch', md: 'center' },
                        justifyContent: 'space-between',
                        gap: 2,
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.4, minWidth: 0, flex: 1 }}>
                        <Avatar
                          sx={{
                            width: 44,
                            height: 44,
                            bgcolor: statusStyle.bg,
                            color: statusStyle.color,
                            border: `1px solid ${statusStyle.border}`,
                            fontSize: '0.8rem',
                            fontWeight: 850,
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(request.full_name)}
                        </Avatar>

                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap', mb: 0.8 }}>
                            <Typography sx={{ color: C.text1, fontSize: '0.9rem', fontWeight: 800, overflowWrap: 'anywhere' }}>
                              {request.full_name}
                            </Typography>

                            <Chip
                              label={request.status}
                              size="small"
                              sx={{
                                height: 22,
                                px: 0.2,
                                borderRadius: 1.3,
                                bgcolor: statusStyle.bg,
                                color: statusStyle.color,
                                border: `1px solid ${statusStyle.border}`,
                                fontSize: '0.63rem',
                                fontWeight: 800,
                                textTransform: 'capitalize',
                              }}
                            />

                            {request.intended_role && (
                              <Chip
                                label={request.intended_role}
                                size="small"
                                sx={{
                                  height: 22,
                                  px: 0.2,
                                  borderRadius: 1.3,
                                  bgcolor: request.intended_role === 'member' ? '#faf5ff' : '#f0fdf4',
                                  color: request.intended_role === 'member' ? '#7e22ce' : '#15803d',
                                  border: `1px solid ${request.intended_role === 'member' ? '#e9d5ff' : '#bbf7d0'}`,
                                  fontSize: '0.63rem',
                                  fontWeight: 800,
                                  textTransform: 'capitalize',
                                }}
                              />
                            )}
                          </Box>

                          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.8, sm: 1.5 }, flexWrap: 'wrap' }}>
                            <Typography sx={{ color: C.text3, fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 0.45, overflowWrap: 'anywhere' }}>
                              <MailOutlineRoundedIcon sx={{ fontSize: 14, color: C.text4 }} />
                              {request.email}
                            </Typography>
                            <Typography sx={{ color: C.text3, fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 0.45 }}>
                              <PhoneIphoneRoundedIcon sx={{ fontSize: 14, color: C.text4 }} />
                              {request.mobile}
                            </Typography>
                            <Typography sx={{ color: C.text3, fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 0.45 }}>
                              <PlaceRoundedIcon sx={{ fontSize: 14, color: C.text4 }} />
                              {request.area_name || 'Area not provided'}
                            </Typography>
                            <Typography sx={{ color: C.text4, fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 0.45 }}>
                              <CalendarMonthRoundedIcon sx={{ fontSize: 14 }} />
                              {formatDate(request.created_at)}
                            </Typography>
                          </Box>

                          {request.rejection_reason && (
                            <Box sx={{ mt: 1.25, p: 1.1, borderRadius: 1.75, bgcolor: '#fef2f2', border: '1px solid #fecaca' }}>
                              <Typography sx={{ color: '#b91c1c', fontSize: '0.7rem', lineHeight: 1.45 }}>
                                <Box component="span" sx={{ fontWeight: 800 }}>Rejection reason:</Box>{' '}
                                {request.rejection_reason}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Box>

                      {isPending && (
                        <Box
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(2, auto)' },
                            gap: 1,
                            width: { xs: '100%', md: 'auto' },
                            flexShrink: 0,
                          }}
                        >
                          <Button
                            onClick={() => {
                              setApproveModal(request);
                              setIntendedRole('');
                            }}
                            startIcon={<CheckCircleRoundedIcon />}
                            sx={{
                              minHeight: 40,
                              px: 1.8,
                              borderRadius: 2,
                              textTransform: 'none',
                              fontWeight: 800,
                              fontSize: '0.76rem',
                              color: '#fff',
                              bgcolor: C.violet,
                              boxShadow: '0 7px 16px rgba(124,58,237,.17)',
                              '&:hover': { bgcolor: C.violetDark, boxShadow: '0 9px 20px rgba(124,58,237,.23)' },
                            }}
                          >
                            Approve
                          </Button>

                          <Button
                            onClick={() => {
                              setRejectModal(request);
                              setRejectReason('');
                            }}
                            startIcon={<CancelRoundedIcon />}
                            sx={{
                              minHeight: 40,
                              px: 1.8,
                              borderRadius: 2,
                              textTransform: 'none',
                              fontWeight: 800,
                              fontSize: '0.76rem',
                              color: '#b91c1c',
                              bgcolor: '#fef2f2',
                              border: '1px solid #fecaca',
                              '&:hover': { bgcolor: '#fee2e2', borderColor: '#fca5a5' },
                            }}
                          >
                            Reject
                          </Button>
                        </Box>
                      )}
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </Box>
      </Paper>

      {/* Approve dialog */}
      <Dialog
        open={Boolean(approveModal)}
        onClose={() => !approveMutation.isPending && setApproveModal(null)}
        maxWidth="sm"
        fullWidth
        fullScreen={isMobile}
        slotProps={{
          paper: {
            sx: {
              borderRadius: { xs: 0, sm: 3.5 },
              overflow: 'hidden',
              m: { xs: 0, sm: 2 },
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ position: 'relative', overflow: 'hidden', p: { xs: 2.25, sm: 2.75 }, background: 'linear-gradient(120deg, #f5f3ff, #ffffff)', borderBottom: '1px solid #ddd6fe' }}>
            <Box sx={{ position: 'absolute', width: 110, height: 110, borderRadius: '50%', bgcolor: 'rgba(139,92,246,.10)', top: -55, right: -25 }} />
            <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1.4 }}>
              <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: C.violet, color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(124,58,237,.20)' }}>
                <CheckCircleRoundedIcon sx={{ fontSize: 23 }} />
              </Box>
              <Box>
                <Typography sx={{ color: C.text1, fontSize: '1rem', fontWeight: 850 }}>Approve registration</Typography>
                <Typography sx={{ color: C.text3, fontSize: '0.72rem', mt: 0.2 }}>Verify the details and assign the correct account role.</Typography>
              </Box>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: { xs: 2, sm: 2.75 }, py: 2.5, display: 'flex', flexDirection: 'column', gap: 2.25 }}>
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: C.surface, border: `1px solid ${C.border}` }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.75 }}>
              <Avatar sx={{ width: 42, height: 42, bgcolor: '#ede9fe', color: C.violetDark, fontSize: '0.78rem', fontWeight: 850 }}>
                {getInitials(approveModal?.full_name)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ color: C.text1, fontSize: '0.86rem', fontWeight: 800, overflowWrap: 'anywhere' }}>{approveModal?.full_name}</Typography>
                <Typography sx={{ color: C.text4, fontSize: '0.68rem' }}>Registration applicant</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1.2 }}>
              {[
                ['Email', approveModal?.email],
                ['Mobile', approveModal?.mobile],
                ['Area', approveModal?.area_name],
                ['Requested', approveModal?.created_at ? formatDate(approveModal.created_at) : '—'],
              ].map(([label, value]) => (
                <Box key={label} sx={{ p: 1.15, borderRadius: 1.75, bgcolor: '#fff', border: `1px solid ${C.border}`, minWidth: 0 }}>
                  <Typography sx={{ color: C.text4, fontSize: '0.61rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.7 }}>{label}</Typography>
                  <Typography sx={{ color: C.text2, fontSize: '0.75rem', fontWeight: 650, mt: 0.25, overflowWrap: 'anywhere' }}>{value || '—'}</Typography>
                </Box>
              ))}
            </Box>
          </Box>

          <TextField
            select
            fullWidth
            label="Assign role"
            value={intendedRole}
            onChange={event => setIntendedRole(event.target.value)}
            helperText="Choose the access level this person should receive."
            slotProps={{
              select: {
                MenuProps: {
                  slotProps: {
                    paper: {
                      sx: {
                        mt: 0.75,
                        borderRadius: 2.25,
                        border: `1px solid ${C.border}`,
                        boxShadow: '0 14px 34px rgba(15,23,42,.14)',
                        '& .MuiMenuItem-root': { mx: 0.75, my: 0.35, borderRadius: 1.5, minHeight: 44 },
                      },
                    },
                  },
                },
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2.25,
                bgcolor: '#fff',
                '& fieldset': { borderColor: C.border },
                '&:hover fieldset': { borderColor: '#c4b5fd' },
                '&.Mui-focused fieldset': { borderColor: C.violet },
              },
              '& .MuiInputLabel-root.Mui-focused': { color: C.violetDark },
              '& .MuiFormHelperText-root': { mx: 0.25, color: C.text4, fontSize: '0.67rem' },
            }}
          >
            {allowedRoles.map(role => (
              <MenuItem key={role.value} value={role.value}>
                <Box>
                  <Typography sx={{ color: C.text1, fontSize: '0.8rem', fontWeight: 750 }}>{role.label}</Typography>
                  <Typography sx={{ color: C.text4, fontSize: '0.67rem' }}>
                    {role.value === 'member' ? 'Can participate in and resolve service tickets' : 'Can access beneficiary services and raise requests'}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
          </TextField>

          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1.4, borderRadius: 2, bgcolor: C.lavender, border: '1px solid #ddd6fe' }}>
            <ShieldRoundedIcon sx={{ color: C.violetDark, fontSize: 18, mt: 0.1, flexShrink: 0 }} />
            <Typography sx={{ color: '#5b21b6', fontSize: '0.71rem', lineHeight: 1.5 }}>
              Approval creates the account, generates a referral code and sends the person a welcome notification.
            </Typography>
          </Box>
        </DialogContent>

        <Divider />
        <DialogActions sx={{ p: { xs: 1.5, sm: 2 }, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'auto auto' }, justifyContent: 'end', gap: 1 }}>
          <Button
            onClick={() => setApproveModal(null)}
            disabled={approveMutation.isPending}
            sx={{ minHeight: 42, px: 2, borderRadius: 2, textTransform: 'none', color: C.text3, fontWeight: 750, bgcolor: '#f8fafc', border: `1px solid ${C.border}` }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => approveModal && approveMutation.mutate({ id: approveModal.id, role: intendedRole })}
            disabled={!intendedRole || approveMutation.isPending}
            startIcon={!approveMutation.isPending ? <CheckCircleRoundedIcon /> : undefined}
            sx={{
              minHeight: 42,
              px: 2.4,
              borderRadius: 2,
              textTransform: 'none',
              color: '#fff',
              bgcolor: C.violet,
              fontWeight: 800,
              boxShadow: '0 8px 18px rgba(124,58,237,.18)',
              '&:hover': { bgcolor: C.violetDark, boxShadow: '0 10px 22px rgba(124,58,237,.24)' },
              '&.Mui-disabled': { bgcolor: '#c4b5fd', color: '#fff' },
            }}
          >
            {approveMutation.isPending ? <CircularProgress size={20} color="inherit" /> : 'Approve account'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject dialog */}
      <Dialog
        open={Boolean(rejectModal)}
        onClose={() => !rejectMutation.isPending && setRejectModal(null)}
        maxWidth="xs"
        fullWidth
        fullScreen={isMobile}
        slotProps={{
          paper: {
            sx: {
              borderRadius: { xs: 0, sm: 3.5 },
              overflow: 'hidden',
              m: { xs: 0, sm: 2 },
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ position: 'relative', overflow: 'hidden', p: { xs: 2.25, sm: 2.6 }, background: 'linear-gradient(120deg, #fff1f2, #ffffff)', borderBottom: '1px solid #fecdd3' }}>
            <Box sx={{ position: 'absolute', width: 105, height: 105, borderRadius: '50%', bgcolor: 'rgba(244,63,94,.08)', top: -55, right: -25 }} />
            <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1.35 }}>
              <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: '#e11d48', color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(225,29,72,.18)' }}>
                <CancelRoundedIcon sx={{ fontSize: 23 }} />
              </Box>
              <Box>
                <Typography sx={{ color: C.text1, fontSize: '1rem', fontWeight: 850 }}>Reject request</Typography>
                <Typography sx={{ color: C.text3, fontSize: '0.72rem', mt: 0.2 }}>Provide a clear reason before rejecting this registration.</Typography>
              </Box>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: { xs: 2, sm: 2.6 }, py: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1, p: 1.4, borderRadius: 2, bgcolor: C.surface, border: `1px solid ${C.border}`, mb: 2 }}>
            <Avatar sx={{ width: 38, height: 38, bgcolor: '#fee2e2', color: '#b91c1c', fontSize: '0.72rem', fontWeight: 850 }}>
              {getInitials(rejectModal?.full_name)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ color: C.text1, fontSize: '0.8rem', fontWeight: 800, overflowWrap: 'anywhere' }}>{rejectModal?.full_name}</Typography>
              <Typography sx={{ color: C.text4, fontSize: '0.67rem', overflowWrap: 'anywhere' }}>{rejectModal?.email}</Typography>
            </Box>
          </Box>

          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Reason for rejection"
            placeholder="Explain why this registration cannot be approved..."
            value={rejectReason}
            onChange={event => setRejectReason(event.target.value)}
            helperText={`${rejectReason.trim().length} characters`}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2.25,
                bgcolor: '#fff',
                alignItems: 'flex-start',
                '& fieldset': { borderColor: C.border },
                '&:hover fieldset': { borderColor: '#fda4af' },
                '&.Mui-focused fieldset': { borderColor: '#e11d48' },
              },
              '& .MuiInputLabel-root.Mui-focused': { color: '#be123c' },
              '& .MuiFormHelperText-root': { mx: 0.25, textAlign: 'right', color: C.text4, fontSize: '0.66rem' },
            }}
          />

          <Typography sx={{ color: C.text4, fontSize: '0.68rem', lineHeight: 1.5, mt: 1.25 }}>
            The applicant may see this reason, so keep the explanation specific and respectful.
          </Typography>
        </DialogContent>

        <Divider />
        <DialogActions sx={{ p: { xs: 1.5, sm: 2 }, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'auto auto' }, justifyContent: 'end', gap: 1 }}>
          <Button
            onClick={() => setRejectModal(null)}
            disabled={rejectMutation.isPending}
            sx={{ minHeight: 42, px: 2, borderRadius: 2, textTransform: 'none', color: C.text3, fontWeight: 750, bgcolor: '#f8fafc', border: `1px solid ${C.border}` }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => rejectModal && rejectMutation.mutate({ id: rejectModal.id, reason: rejectReason })}
            disabled={!rejectReason.trim() || rejectMutation.isPending}
            startIcon={!rejectMutation.isPending ? <CancelRoundedIcon /> : undefined}
            sx={{
              minHeight: 42,
              px: 2.4,
              borderRadius: 2,
              textTransform: 'none',
              color: '#fff',
              bgcolor: '#e11d48',
              fontWeight: 800,
              boxShadow: '0 8px 18px rgba(225,29,72,.16)',
              '&:hover': { bgcolor: '#be123c', boxShadow: '0 10px 22px rgba(225,29,72,.22)' },
              '&.Mui-disabled': { bgcolor: '#fecdd3', color: '#fff' },
            }}
          >
            {rejectMutation.isPending ? <CircularProgress size={20} color="inherit" /> : 'Reject request'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
