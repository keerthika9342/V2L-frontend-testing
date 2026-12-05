import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { authApi } from '../../api/auth'
import { referralsApi } from '../../api/referrals'
import { promotionApi } from '../../api/tickets'
import { useAuthStore } from '../../store/authStore'
import { Button } from '../../components/ui/Button'
import { PageBackButton } from '../../components/ui/PageBackButton'
import { Input } from '../../components/ui/Input'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import {
  Award,
  Camera,
  Check,
  Copy,
  Edit3,
  GitBranch,
  Globe2,
  Hash,
  KeyRound,
  Link2,
  LockKeyhole,
  Mail,
  MapPin,
  MapPinned,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  UploadCloud,
  User,
  UserRoundCheck,
  Users,
} from 'lucide-react'

const PROFILE_FIELDS = [
  { key: 'full_name', label: 'Full name' },
  { key: 'mobile', label: 'Mobile number' },
  { key: 'age', label: 'Age' },
  { key: 'primary_contact', label: 'Primary contact' },
  { key: 'street', label: 'Street' },
  { key: 'address', label: 'Address' },
] as const

const PASSWORD_FIELDS = [
  { key: 'old_password', label: 'Current password' },
  { key: 'new_password', label: 'New password' },
  { key: 'confirm_password', label: 'Confirm new password' },
] as const

const roleAvatarClass: Record<string, string> = {
  leader: 'from-blue-600 to-sky-500',
  member: 'from-indigo-600 to-blue-500',
  beneficiary: 'from-cyan-600 to-sky-500',
  admin: 'from-slate-700 to-blue-700',
  super_admin: 'from-slate-800 to-indigo-700',
}

const roleBadgeVariant = (role?: string): any => {
  if (role === 'leader') return 'blue'
  if (role === 'member') return 'purple'
  return 'gray'
}

const InfoTile: React.FC<{
  label: string
  value?: React.ReactNode
  icon: React.ReactNode
}> = ({ label, value, icon }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
    <div className="flex items-start gap-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-1 wrap-break-word text-sm font-semibold text-slate-700">
          {value || '—'}
        </p>
      </div>
    </div>
  </div>
)

const SectionHeading: React.FC<{
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
    <div className="flex min-w-0 items-start gap-3">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-slate-800 sm:text-base">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>
        )}
      </div>
    </div>
    {action}
  </div>
)

export const ProfilePage: React.FC = () => {
  const { t } = useTranslation()
  const user = useAuthStore(s => s.user)
  const setAuth = useAuthStore(s => s.setAuth)
  const clearAuth = useAuthStore(s => s.clearAuth)
  const qc = useQueryClient()

  const [editModal, setEditModal] = useState(false)
  const [pwModal, setPwModal] = useState(false)
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({})
  const [pwForm, setPwForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  })

  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => authApi.getProfile().then(r => r.data),
  })

  const { data: referralLinkData } = useQuery({
    queryKey: ['my-referral-link'],
    queryFn: () => referralsApi.getMyLink().then(r => r.data),
    enabled: ['leader', 'member', 'admin'].includes(user?.role ?? ''),
  })

  const { data: leaderProfileData } = useQuery({
    queryKey: ['leader-profile-page'],
    queryFn: () => promotionApi.myProfile().then(r => r.data),
    enabled: user?.role === 'leader',
    retry: false,
  })

  const { data: treeData } = useQuery({
    queryKey: ['referral-tree-me'],
    queryFn: () => referralsApi.getTree().then(r => r.data),
    enabled: ['leader', 'member'].includes(user?.role ?? ''),
  })

  const updateMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => {
        if (v) {
          if ((k === 'profile_photo' || k === 'id_proof') && v[0]) {
            fd.append(k, v[0])
          } else {
            fd.append(k, String(v))
          }
        }
      })
      return authApi.updateProfile(fd)
    },
    onSuccess: res => {
      toast.success('Profile updated')
      setAuth(res.data)
      qc.invalidateQueries({ queryKey: ['profile'] })
      setEditModal(false)
    },
    onError: () => toast.error('Update failed'),
  })

  const pwMutation = useMutation({
    mutationFn: () => authApi.changePassword(pwForm),
    onSuccess: () => {
      clearAuth()
      window.location.assign('/login')
    },
    onError: (e: any) =>
      toast.error(e.response?.data?.old_password || 'Error'),
  })

  const copyLink = () => {
    if (referralLinkData?.referral_link) {
      navigator.clipboard.writeText(referralLinkData.referral_link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const profile = profileData ?? user

  const renderTreeNode = (node: any, depth = 0): React.ReactNode => (
    <div
      key={node.id}
      style={{ marginLeft: Math.min(depth, 5) * 12 }}
      className="relative border-l-2 border-blue-100 py-1 pl-3"
    >
      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">
            {node.full_name?.slice(0, 1)?.toUpperCase() || <User size={14} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              {node.full_name}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge
                label={node.role}
                variant={roleBadgeVariant(node.role)}
              />
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                {node.star_count}
              </span>
              {!node.is_active && <Badge label="Inactive" variant="red" />}
            </div>
          </div>
        </div>
      </div>
      {node.children?.map((child: any) =>
        renderTreeNode(child, depth + 1),
      )}
    </div>
  )

  if (profileLoading && !profile) {
    return (
      <div className="mx-auto max-w-5xl animate-pulse space-y-5">
        <div className="h-52 rounded-3xl bg-slate-100" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-40 rounded-3xl bg-slate-100" />
          <div className="h-40 rounded-3xl bg-slate-100" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
      {/* Page heading */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-200">
              <User size={19} />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
                Account centre
              </p>
              <div className="flex items-center gap-2">
                <PageBackButton to="/app/dashboard" />
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  {t('profile.title')}
                </h1>
              </div>
            </div>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Manage your identity, account security, performance and referral network.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setForm({})
              setEditModal(true)
            }}
            className="min-h-11 w-full border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 sm:w-auto"
          >
            <Edit3 size={14} />
            {t('profile.editProfile')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPwModal(true)}
            className="min-h-11 w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 sm:w-auto"
          >
            <KeyRound size={14} />
            Password
          </Button>
        </div>
      </section>

      {/* Profile workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Digital identity card */}
        <aside className="overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-xl shadow-blue-100/70 lg:col-span-4 lg:sticky lg:top-6 xl:col-span-3">
          <div className="relative overflow-hidden bg-linear-to-br from-slate-950 via-blue-950 to-blue-700 px-5 pb-24 pt-5 text-white">
            <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-sky-400/20 blur-sm" />
            <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-blue-400/20" />
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.18) 1px, transparent 0)',
                backgroundSize: '20px 20px',
              }}
            />

            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-blue-200">
                  Member profile
                </p>
                <p className="mt-1 text-xs text-white/65">Voice2Leader</p>
              </div>
              <span
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-bold backdrop-blur-sm ${
                  profile?.is_active
                    ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-100'
                    : 'border-red-300/30 bg-red-400/15 text-red-100'
                }`}
              >
                <ShieldCheck size={12} />
                {profile?.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>

          <div className="relative px-5 pb-5">
            <div className="-mt-16 flex flex-col items-center text-center">
              <div className="relative">
                <div
                  className={`grid h-32 w-32 place-items-center overflow-hidden rounded-full bg-linear-to-br text-white shadow-2xl ring-4 ring-white ${
                    roleAvatarClass[profile?.role ?? ''] ??
                    'from-slate-500 to-slate-700'
                  }`}
                >
                  {profile?.profile_photo ? (
                    <img
                      src={profile.profile_photo}
                      className="h-full w-full object-cover"
                      alt={profile?.full_name || 'Profile'}
                    />
                  ) : (
                    <User size={44} />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setForm({})
                    setEditModal(true)
                  }}
                  aria-label="Change profile photo"
                  className="absolute -bottom-2 -right-2 grid h-10 w-10 place-items-center rounded-2xl border-4 border-white bg-blue-600 text-white shadow-lg transition hover:bg-blue-700"
                >
                  <Camera size={17} />
                </button>
              </div>

              <h2 className="mt-4 wrap-break-word text-xl font-extrabold text-slate-900">
                {profile?.full_name || t('profile.title')}
              </h2>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <Badge
                  label={profile?.role ?? ''}
                  variant={roleBadgeVariant(profile?.role)}
                />
                {!profile?.is_active && <Badge label="Inactive" variant="red" />}
              </div>

              <div className="mt-4 w-full space-y-2">
                <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-left">
                  <Mail size={15} className="shrink-0 text-blue-600" />
                  <span className="truncate text-xs font-semibold text-slate-600">
                    {profile?.email || '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-left">
                  <Phone size={15} className="shrink-0 text-blue-600" />
                  <span className="text-xs font-semibold text-slate-600">
                    {profile?.mobile || '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-center">
                <Star size={17} className="mx-auto fill-amber-400 text-amber-400" />
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {profile?.star_count ?? 0}
                </p>
                <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                  Stars
                </p>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3 text-center">
                <Award size={17} className="mx-auto text-blue-600" />
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {profile?.tickets_rated ?? 0}
                </p>
                <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                  Rated
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setForm({})
                  setEditModal(true)
                }}
                className="min-h-11 w-full bg-blue-600 text-white hover:bg-blue-700"
              >
                <Edit3 size={14} />
                Edit profile
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPwModal(true)}
                className="min-h-11 w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <KeyRound size={14} />
                Change password
              </Button>
            </div>
          </div>
        </aside>

        {/* Profile information */}
        <main className="min-w-0 space-y-5 lg:col-span-8 xl:col-span-9">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <SectionHeading
              icon={<MapPinned size={18} />}
              title="Account overview"
              description="Your location and referral identity information."
            />

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
              <InfoTile
                label="Area"
                value={profile?.area_name}
                icon={<MapPin size={16} />}
              />
              <InfoTile
                label="Pin code"
                value={profile?.pin_code}
                icon={<Hash size={16} />}
              />
              <InfoTile
                label="District"
                value={profile?.district_name}
                icon={<MapPinned size={16} />}
              />
              <InfoTile
                label="State"
                value={profile?.state_name}
                icon={<Globe2 size={16} />}
              />
              <InfoTile
                label="Country"
                value={profile?.country_name}
                icon={<Globe2 size={16} />}
              />
              {profile?.referred_by_name && (
                <InfoTile
                  label="Referred by"
                  value={profile.referred_by_name}
                  icon={<UserRoundCheck size={16} />}
                />
              )}
            </div>

            {profile?.inactive_reason && (
              <div className="mx-4 mb-4 rounded-2xl border border-red-200 bg-red-50 p-3.5 sm:mx-6 sm:mb-6">
                <p className="text-xs font-bold uppercase tracking-wide text-red-600">
                  Inactive reason
                </p>
                <p className="mt-1 text-sm leading-6 text-red-700">
                  {profile.inactive_reason}
                </p>
              </div>
            )}
          </section>

          {user?.role === 'leader' && leaderProfileData && (
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <SectionHeading
                icon={<TrendingUp size={18} />}
                title="Leadership performance"
                description="Track your current level and team contribution."
                action={
                  leaderProfileData.promotion_due ? (
                    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-700">
                      <Sparkles size={13} />
                      Promotion due
                    </span>
                  ) : undefined
                }
              />

              <div className="grid grid-cols-1 gap-3 p-4 sm:p-6 md:grid-cols-3">
                <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-blue-700 to-indigo-700 p-4 text-white">
                  <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/10" />
                  <div className="relative flex items-center gap-3">
                    <div
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/20 text-sm font-extrabold shadow-sm"
                      style={{
                        backgroundColor:
                          leaderProfileData.leader_level_color || '#2563eb',
                      }}
                    >
                      {leaderProfileData.leader_level_name
                        ?.slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-blue-100">
                        Current level
                      </p>
                      <p className="mt-1 truncate text-lg font-extrabold">
                        {leaderProfileData.leader_level_name}
                      </p>
                      <p className="mt-1 text-xs text-white/70">
                        {leaderProfileData.member_count} members · threshold{' '}
                        {leaderProfileData.leader_level?.member_threshold}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                        Personal stars
                      </p>
                      <p className="mt-2 text-3xl font-extrabold text-amber-600">
                        {leaderProfileData.personal_stars}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {leaderProfileData.personal_tickets_rated} tickets rated
                      </p>
                    </div>
                    <Star size={21} className="fill-amber-500 text-amber-500" />
                  </div>
                </div>

                <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                        Performance
                      </p>
                      <p className="mt-2 text-3xl font-extrabold text-indigo-600">
                        {leaderProfileData.performance_stars}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        From members below
                      </p>
                    </div>
                    <TrendingUp size={21} className="text-indigo-600" />
                  </div>
                </div>
              </div>
            </section>
          )}

          {profile?.referral_code && user?.role !== 'beneficiary' && (
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <SectionHeading
                icon={<Link2 size={18} />}
                title={t('profile.referralCode')}
                description="Share your personal code and referral link."
              />

              <div className="grid grid-cols-1 gap-4 p-4 sm:p-6 md:grid-cols-3">
                <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-blue-700 to-sky-500 p-4 text-white md:col-span-1">
                  <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />
                  <div className="relative">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-blue-100">
                      Referral code
                    </p>
                    <p className="mt-3 wrap-break-word font-mono text-xl font-extrabold tracking-wider">
                      {profile.referral_token || profile.referral_code}
                    </p>
                    {referralLinkData?.allowed_roles && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {referralLinkData.allowed_roles.map((role: string) => (
                          <span
                            key={role}
                            className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-xs font-bold capitalize text-white"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col justify-center md:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Shareable link
                  </p>
                  {referralLinkData?.referral_link ? (
                    <>
                      <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <p className="wrap-break-word text-xs leading-5 text-slate-600 sm:text-sm">
                          {referralLinkData.referral_link}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={copyLink}
                        className={`mt-3 min-h-11 w-full sm:w-fit ${
                          copied
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check size={14} />
                            {t('profile.copied')}
                          </>
                        ) : (
                          <>
                            <Copy size={14} />
                            {t('profile.copyLink')}
                          </>
                        )}
                      </Button>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-slate-400">Referral link unavailable.</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {treeData && (
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <SectionHeading
                icon={<GitBranch size={18} />}
                title={t('profile.myReferrals')}
                description="People connected through your referral network."
              />

              <div className="p-4 sm:p-6">
                {treeData.children?.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-blue-100 bg-blue-50/40 px-4 py-10 text-center">
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-blue-500 shadow-sm">
                      <Users size={24} />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-700">
                      No referrals yet
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                      Share your referral link and your network will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-96 overflow-auto rounded-2xl border border-slate-100 bg-slate-50/70 p-2 sm:p-3">
                    {treeData.children?.map((child: any) =>
                      renderTreeNode(child),
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Edit profile modal */}
      <Modal
        open={editModal}
        onClose={() => setEditModal(false)}
        title={t('profile.editProfile')}
        size="lg"
      >
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-linear-to-r from-blue-50 via-sky-50 to-white p-4">
            <div className="pointer-events-none absolute -right-7 -top-9 h-28 w-28 rounded-full bg-blue-200/35" />
            <div className="relative flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-blue-600 to-sky-500 text-white shadow-sm">
                <Edit3 size={20} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-800">
                  Update your personal details
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Only the fields you change will be submitted.
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
                <User size={15} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Personal information
                </p>
                <p className="text-xs text-slate-500">
                  Keep your contact and address information current.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {PROFILE_FIELDS.map(field => (
                <Input
                  key={field.key}
                  label={field.label}
                  value={
                    form[field.key] ??
                    profile?.[field.key as keyof typeof profile] ??
                    ''
                  }
                  onChange={event =>
                    setForm(previous => ({
                      ...previous,
                      [field.key]: event.target.value,
                    }))
                  }
                />
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-blue-100 bg-white text-blue-600 shadow-sm">
                <Camera size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-800">
                  Profile photo
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Select a clear square image for the best result.
                </p>

                <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50 px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-100 sm:inline-flex">
                  <UploadCloud size={15} />
                  Choose photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={event =>
                      setForm(previous => ({
                        ...previous,
                        profile_photo: event.target.files,
                      }))
                    }
                    className="hidden"
                  />
                </label>

                {form.profile_photo?.[0] && (
                  <p className="mt-2 truncate text-xs font-semibold text-emerald-600">
                    ✓ {form.profile_photo[0].name}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setEditModal(false)}
              className="w-full sm:w-auto"
            >
              {t('common.cancel')}
            </Button>
            <Button
              loading={updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
              className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
            >
              <ShieldCheck size={15} />
              {t('common.save')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Change password modal */}
      <Modal
        open={pwModal}
        onClose={() => setPwModal(false)}
        title="Change Password"
      >
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-linear-to-r from-blue-50 to-white p-4">
            <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-blue-200/35" />
            <div className="relative flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-blue-600 to-sky-500 text-white shadow-sm">
                <LockKeyhole size={20} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-800">
                  Protect your account
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Enter your current password before creating a new one.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {PASSWORD_FIELDS.map(field => (
              <Input
                key={field.key}
                label={field.label}
                type="password"
                value={pwForm[field.key]}
                onChange={event =>
                  setPwForm(previous => ({
                    ...previous,
                    [field.key]: event.target.value,
                  }))
                }
              />
            ))}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
            <p className="text-xs leading-5 text-amber-700">
              Use a strong password that you do not use on another account.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setPwModal(false)}
              className="w-full sm:w-auto"
            >
              {t('common.cancel')}
            </Button>
            <Button
              loading={pwMutation.isPending}
              onClick={() => pwMutation.mutate()}
              className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
            >
              <KeyRound size={15} />
              {t('common.save')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
