import React, { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useAuthStore } from '../../store/authStore'
import { PageBackButton } from '../../components/ui/PageBackButton'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { Badge } from '../../components/ui/Badge'
import {
  getSkillCategories, getMySkills, addMySkill, deleteMySkill,
  searchSkills, getOrgCategories, getMyOrganisations,
  createOrganisation, getPosts, createPost, updatePost, deletePost,
  applyToJob, getPostApplications, getMyApplications, updateApplicationStatus,
  type SkillCategory, type UserSkill, type Organisation,
  type OrgPost, type PostType, type JobApplication, type ApplicationStatus,
} from '../../api/work'
import { geoApi } from '../../api/geo'
import { SkillPersonCard, MyChats } from './SkillChat'
import {
  Wrench, Building2, Newspaper, Briefcase,
  Plus, Trash2, Search, MapPin, Phone, Globe,
  Mail, ChevronDown, Edit2, Users, X, CheckCircle,
  Clock, Eye, MessageCircle,
} from 'lucide-react'

// ── helpers ────────────────────────────────────────────────────────────────
const unwrapAreas = (data: any) => Array.isArray(data) ? data : (data?.results ?? [])

const orgStatusBadge = (s: string) => {
  if (s === 'approved') return <Badge label="Approved" variant="green" />
  if (s === 'pending')  return <Badge label="Pending"  variant="yellow" />
  return <Badge label="Rejected" variant="red" />
}

const postTypeBadge = (t: PostType) => {
  const map: Record<PostType, { label: string; variant: any }> = {
    job:          { label: 'Job',             variant: 'blue'   },
    announcement: { label: 'Announcement',    variant: 'purple' },
    event:        { label: 'Event',           variant: 'green'  },
    product:      { label: 'Product/Service', variant: 'gray'   },
  }
  const { label, variant } = map[t] ?? { label: t, variant: 'gray' }
  return <Badge label={label} variant={variant} />
}

const fmt = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

// ── Styled Select ──────────────────────────────────────────────────────────
interface SelectOption { value: string | number; label: string }

const StyledSelect: React.FC<{
  label?: string
  options: SelectOption[]
  value: string | number
  onChange: (val: string) => void
  placeholder?: string
  required?: boolean
}> = ({ label, options, value, onChange, placeholder = 'Select...', required }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = options.find(o => String(o.value) === String(value))

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative">
      {label && (
        <label className="block text-xs font-medium text-gray-600 mb-1">
          {label}{required && ' *'}
        </label>
      )}
      <button type="button" onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between px-3 py-2 text-sm border rounded-lg bg-white transition
          ${open ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-300 hover:border-gray-400'}`}>
        <span className={selected ? 'text-gray-800' : 'text-gray-400'}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          <div className="max-h-52 overflow-y-auto">
            {placeholder && (
              <button type="button" onClick={() => { onChange(''); setOpen(false) }}
                className={`w-full text-left px-4 py-2.5 text-sm transition
                  ${!value ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                {placeholder}
              </button>
            )}
            {options.map(opt => (
              <button key={opt.value} type="button"
                onClick={() => { onChange(String(opt.value)); setOpen(false) }}
                className={`w-full text-left px-4 py-2.5 text-sm transition
                  ${String(opt.value) === String(value) ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-50'}`}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Multi-select area chips ────────────────────────────────────────────────
const MultiAreaSelect: React.FC<{
  areas: any[]
  selected: number[]
  onChange: (ids: number[]) => void
  userAreaId?: number
}> = ({ areas, selected, onChange, userAreaId }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter(s => s !== id) : [...selected, id])

  const selectedAreas = areas.filter(a => selected.includes(a.id))

  return (
    <div ref={ref} className="relative">
      <label className="block text-xs font-medium text-gray-600 mb-1">Target Areas *</label>
      {selectedAreas.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selectedAreas.map(a => (
            <span key={a.id}
              className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-200">
              {a.name} ({a.pin_code})
              <button type="button" onClick={() => toggle(a.id)} className="hover:text-blue-900">
                <X size={10} />
              </button>
            </span>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between px-3 py-2 text-sm border rounded-lg bg-white transition
          ${open ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-300 hover:border-gray-400'}`}>
        <span className="text-gray-400">
          {selected.length === 0 ? 'Select areas...' : `${selected.length} area${selected.length > 1 ? 's' : ''} selected`}
        </span>
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          <div className="max-h-52 overflow-y-auto">
            {userAreaId && (
              <button type="button" onClick={() => toggle(userAreaId)}
                className={`w-full text-left px-4 py-2.5 text-sm transition font-medium
                  ${selected.includes(userAreaId) ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}>
                ★ Your area — {areas.find(a => a.id === userAreaId)?.name ?? ''} (auto-suggested)
              </button>
            )}
            {areas.map(a => (
              <button key={a.id} type="button" onClick={() => toggle(a.id)}
                className={`w-full text-left px-4 py-2.5 text-sm transition flex items-center justify-between
                  ${selected.includes(a.id) ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-50'}`}>
                <span>{a.name} ({a.pin_code})</span>
                {selected.includes(a.id) && <CheckCircle size={14} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

type Tab = 'skills' | 'organisations' | 'posts' | 'jobs'

// ══════════════════════════════════════════════════════════════════════════
export const WorkPage: React.FC = () => {
  const user = useAuthStore(s => s.user)
  const isBeneficiary = user?.role === 'beneficiary'
  const [tab, setTab] = useState<Tab>('skills')

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'skills',        label: 'Skills',          icon: <Wrench size={16} /> },
    ...(!isBeneficiary ? [{ key: 'organisations' as Tab, label: 'Organisations', icon: <Building2 size={16} /> }] : []),
    { key: 'posts',         label: 'Posts & Jobs',    icon: <Newspaper size={16} /> },
    { key: 'jobs',          label: 'My Applications', icon: <Briefcase size={16} /> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <PageBackButton to="/app/dashboard" />
          <h1 className="text-2xl font-bold text-gray-800">Work & Organisations</h1>
        </div>
        <p className="text-sm text-gray-500 mt-1">
          {isBeneficiary ? 'Add your skills so others can find you for work.' : 'Manage your skills, organisations, and job posts.'}
        </p>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${tab === t.key ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {tab === 'skills'        && <SkillsTab isBeneficiary={isBeneficiary} user={user} />}
      {tab === 'organisations' && !isBeneficiary && <OrganisationsTab user={user} />}
      {tab === 'posts'         && <PostsTab user={user} isBeneficiary={isBeneficiary} />}
      {tab === 'jobs'          && <MyApplicationsTab />}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// SKILLS TAB
// ══════════════════════════════════════════════════════════════════════════
const SkillsTab: React.FC<{ isBeneficiary: boolean; user: any }> = () => {
  const qc = useQueryClient()
  const [addModal, setAddModal]           = useState(false)
  const [searchModal, setSearchModal]     = useState(false)
  const [selectedSkill, setSelectedSkill] = useState('')
  const [desc, setDesc]                   = useState('')
  const [searchSkillId, setSearchSkillId] = useState('')
  const [searchPinCode, setSearchPinCode] = useState('')
  const [hasSearched, setHasSearched]     = useState(false)

  const { data: categories = [] } = useQuery<SkillCategory[]>({
    queryKey: ['skill-categories'],
    queryFn: getSkillCategories,
  })
  const { data: mySkills = [], isLoading } = useQuery<UserSkill[]>({
    queryKey: ['my-skills'],
    queryFn: getMySkills,
  })
  const { data: searchResults = [], isLoading: searching, refetch: doSearch } = useQuery<UserSkill[]>({
    queryKey: ['skill-search', searchSkillId, searchPinCode],
    queryFn: () => searchSkills({
      skill: searchSkillId ? Number(searchSkillId) : undefined,
      pin_code: searchPinCode || undefined,
    }),
    enabled: false,
  })

  const addMut = useMutation({
    mutationFn: () => addMySkill({ skill: Number(selectedSkill), description: desc }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-skills'] })
      toast.success('Skill added!')
      setAddModal(false); setSelectedSkill(''); setDesc('')
    },
    onError: () => toast.error('Failed to add skill.'),
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => deleteMySkill(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-skills'] }); toast.success('Skill removed.') },
  })

  const handleSearch = () => { setHasSearched(true); doSearch() }

  const skillOptions: SelectOption[] = categories.map(c => ({ value: c.id, label: c.name }))
  const searchSkillOptions: SelectOption[] = [
    { value: '', label: 'All skills' },
    ...categories.map(c => ({ value: c.id, label: c.name })),
  ]

  return (
    <div className="space-y-6">

      {/* ── Header row ── */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">Your skills help others find you for work. Adding skills is optional.</p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setSearchModal(true)}>
            <Search size={14} /> Find skilled people
          </Button>
          <Button size="sm" onClick={() => setAddModal(true)}>
            <Plus size={14} /> Add Skill
          </Button>
        </div>
      </div>

      {/* ── My Skills ── */}
      {isLoading ? <p className="text-sm text-gray-400">Loading...</p>
        : mySkills.length === 0 ? (
          <div className="text-center py-10 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <Wrench size={32} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-500 text-sm">No skills added yet.</p>
            <Button size="sm" className="mt-3" onClick={() => setAddModal(true)}>Add your first skill</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {mySkills.map(s => (
              <div key={s.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{s.skill_name}</p>
                  {s.description && <p className="text-xs text-gray-500 mt-0.5">{s.description}</p>}
                  <p className="text-xs text-gray-400 mt-1">{fmt(s.added_at)}</p>
                </div>
                <button onClick={() => deleteMut.mutate(s.id)}
                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

      {/* ── My Chats section ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <MessageCircle size={16} className="text-blue-500" />
          <h3 className="text-sm font-semibold text-gray-700">My Chats</h3>
          <span className="text-xs text-gray-400">— conversations about work requests</span>
        </div>
        <MyChats />
      </div>

      {/* ── Add skill modal ── */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add a Skill">
        <div className="space-y-4">
          <StyledSelect label="Skill" required options={skillOptions} value={selectedSkill}
            onChange={setSelectedSkill} placeholder="Select a skill..." />
          <Input label="Description (optional)" placeholder="e.g. 5 years experience in residential wiring"
            value={desc} onChange={e => setDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAddModal(false)}>Cancel</Button>
            <Button onClick={() => addMut.mutate()} loading={addMut.isPending} disabled={!selectedSkill}>
              Add Skill
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Find skilled people modal ── */}
      <Modal open={searchModal} onClose={() => { setSearchModal(false); setHasSearched(false) }}
        title="Find Skilled People" size="lg">
        <div className="space-y-4">
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1 min-w-[160px]">
              <StyledSelect label="Skill" options={searchSkillOptions} value={searchSkillId}
                onChange={setSearchSkillId} placeholder="All skills" />
            </div>
            <div className="flex-1 min-w-[140px]">
              <Input label="Pin Code (optional)" placeholder="e.g. 600001"
                value={searchPinCode} onChange={e => setSearchPinCode(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button onClick={handleSearch} loading={searching}>
                <Search size={14} /> Search
              </Button>
            </div>
          </div>

          {!hasSearched ? (
            <div className="text-center py-8">
              <Search size={28} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm text-gray-400">Select a skill or pin code and click Search.</p>
            </div>
          ) : searching ? (
            <p className="text-center text-sm text-gray-400 py-6">Searching...</p>
          ) : searchResults.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-6">No skilled people found. Try a different skill or area.</p>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              <p className="text-xs text-gray-500 font-medium">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
              </p>
              {searchResults.map(r => (
                <SkillPersonCard key={r.id} skill={r} />
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// ORGANISATIONS TAB
// ══════════════════════════════════════════════════════════════════════════
const OrganisationsTab: React.FC<{ user: any }> = ({ user }) => {
  const qc = useQueryClient()
  const [createModal, setCreateModal] = useState(false)
  const [detailOrg, setDetailOrg]     = useState<Organisation | null>(null)
  const [form, setForm]               = useState<Record<string, any>>({})
  const [logoFile, setLogoFile]       = useState<File | null>(null)

  const { data: myOrgs = [], isLoading } = useQuery<Organisation[]>({
    queryKey: ['my-organisations'],
    queryFn: getMyOrganisations,
  })
  const { data: categories = [] } = useQuery({ queryKey: ['org-categories'], queryFn: getOrgCategories })
  const { data: areas = [] } = useQuery({
    queryKey: ['areas-list'],
    queryFn: () => geoApi.getAreas().then((r: any) => unwrapAreas(r.data)),
  })

  const createMut = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      if (form.name)        fd.append('name', form.name)
      if (form.category)    fd.append('category', String(Number(form.category)))
      if (form.description) fd.append('description', form.description)
      if (form.email)       fd.append('email', form.email)
      if (form.phone)       fd.append('phone', form.phone)
      if (form.website) {
        let url = form.website.trim()
        if (url && !url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url
        fd.append('website', url)
      }
      if (form.address)     fd.append('address', form.address)
      const areaId = form.area ? Number(form.area) : (user?.area ? Number(user.area) : null)
      if (areaId)           fd.append('area', String(areaId))
      if (logoFile)         fd.append('logo', logoFile)
      return createOrganisation(fd)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-organisations'] })
      toast.success('Organisation submitted for approval!')
      setCreateModal(false); setForm({}); setLogoFile(null)
    },
    onError: (e: any) => {
      const err = e?.response?.data
      const msg = err?.detail || Object.values(err || {})[0] || 'Failed to create organisation.'
      toast.error(Array.isArray(msg) ? msg[0] : String(msg))
    },
  })

  const catOptions: SelectOption[]  = (categories as any[]).map(c => ({ value: c.id, label: c.name }))
  const areaOptions: SelectOption[] = (areas as any[]).map(a => ({ value: a.id, label: `${a.name} (${a.pin_code})` }))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">Create and manage your organisations.</p>
        <Button size="sm" onClick={() => setCreateModal(true)}><Plus size={14} /> New Organisation</Button>
      </div>

      {isLoading ? <p className="text-sm text-gray-400">Loading...</p>
        : myOrgs.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <Building2 size={32} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-500 text-sm">No organisations yet.</p>
            <Button size="sm" className="mt-3" onClick={() => setCreateModal(true)}>Create your first organisation</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myOrgs.map(org => (
              <div key={org.id}
                className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition cursor-pointer"
                onClick={() => setDetailOrg(org)}>
                <div className="flex items-start gap-3">
                  {org.logo_url
                    ? <img src={org.logo_url} alt={org.name} className="w-12 h-12 rounded-lg object-cover border" />
                    : <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center text-blue-500"><Building2 size={22} /></div>}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{org.name}</p>
                    <p className="text-xs text-gray-500">{org.category_name}</p>
                    <div className="mt-1">{orgStatusBadge(org.status)}</div>
                  </div>
                </div>
                {org.status === 'rejected' && org.rejection_reason && (
                  <div className="mt-3 p-2 bg-red-50 rounded-lg">
                    <p className="text-xs text-red-600">Rejected: {org.rejection_reason}</p>
                  </div>
                )}
                {org.status === 'pending' && (
                  <div className="mt-3 p-2 bg-yellow-50 rounded-lg flex items-center gap-1.5">
                    <Clock size={12} className="text-yellow-600" />
                    <p className="text-xs text-yellow-700">
                      Awaiting approval{org.current_approver_name ? ` from ${org.current_approver_name}` : ''}
                    </p>
                  </div>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-gray-400">
                  {org.area_name && <span className="flex items-center gap-1"><MapPin size={11} />{org.area_name}</span>}
                  <span>{fmt(org.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Create Organisation" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Organisation Name *" placeholder="e.g. ABC Builders"
              value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <StyledSelect label="Category" required options={catOptions} value={form.category || ''}
              onChange={v => setForm(f => ({ ...f, category: v }))} placeholder="Select category..." />
            <Input label="Email" placeholder="contact@company.com" type="email"
              value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            <Input label="Phone" placeholder="+91 99999 00000"
              value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            <Input label="Website" placeholder="yourwebsite.com"
              value={form.website || ''} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} />
            <StyledSelect label="Area" options={areaOptions} value={form.area || user?.area || ''}
              onChange={v => setForm(f => ({ ...f, area: v }))} placeholder="Auto-detect from your area" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
            <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3} placeholder="Brief description of your organisation..."
              value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Address</label>
            <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={2} placeholder="Full address..."
              value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Logo</label>
            <input type="file" accept="image/*" className="text-sm"
              onChange={e => setLogoFile(e.target.files?.[0] || null)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button onClick={() => createMut.mutate()} loading={createMut.isPending}
              disabled={!form.name || !form.category}>
              Submit for Approval
            </Button>
          </div>
        </div>
      </Modal>

      {detailOrg && (
        <Modal open={!!detailOrg} onClose={() => setDetailOrg(null)} title="Organisation Details" size="lg">
          <OrgDetailView org={detailOrg} />
        </Modal>
      )}
    </div>
  )
}

const OrgDetailView: React.FC<{ org: Organisation }> = ({ org }) => (
  <div className="space-y-4">
    <div className="flex items-start gap-4">
      {org.logo_url
        ? <img src={org.logo_url} alt={org.name} className="w-16 h-16 rounded-xl object-cover border" />
        : <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500"><Building2 size={28} /></div>}
      <div>
        <h3 className="font-bold text-gray-800 text-lg">{org.name}</h3>
        <p className="text-sm text-gray-500">{org.category_name}</p>
        <div className="mt-1">{orgStatusBadge(org.status)}</div>
      </div>
    </div>
    {org.description && <p className="text-sm text-gray-600">{org.description}</p>}
    <div className="grid grid-cols-2 gap-3 text-sm">
      {org.email    && <div className="flex items-center gap-2 text-gray-600"><Mail size={14} />{org.email}</div>}
      {org.phone    && <div className="flex items-center gap-2 text-gray-600"><Phone size={14} />{org.phone}</div>}
      {org.website  && <div className="flex items-center gap-2 text-gray-600"><Globe size={14} /><a href={org.website} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{org.website}</a></div>}
      {org.area_name && <div className="flex items-center gap-2 text-gray-600"><MapPin size={14} />{org.area_name} {org.area_pin_code && `(${org.area_pin_code})`}</div>}
    </div>
    {org.address && <p className="text-sm text-gray-500">{org.address}</p>}
    {org.status === 'rejected' && org.rejection_reason && (
      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-sm font-medium text-red-700">Rejection reason</p>
        <p className="text-sm text-red-600 mt-1">{org.rejection_reason}</p>
      </div>
    )}
    {org.approval_logs.length > 0 && (
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Approval Trail</p>
        <div className="space-y-2">
          {org.approval_logs.map(log => (
            <div key={log.id} className="flex items-start gap-2 text-sm">
              <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                log.action === 'approved' ? 'bg-green-500' : log.action === 'rejected' ? 'bg-red-500' : 'bg-yellow-500'
              }`} />
              <div>
                <span className="font-medium text-gray-700">{log.actor_name}</span>
                <span className="text-gray-400 mx-1">·</span>
                <span className="capitalize text-gray-600">{log.action}</span>
                {log.note && <span className="text-gray-400"> — {log.note}</span>}
                <span className="text-gray-400 text-xs ml-2">{fmt(log.acted_at)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
)

// ══════════════════════════════════════════════════════════════════════════
// POSTS TAB
// ══════════════════════════════════════════════════════════════════════════
const PostsTab: React.FC<{ user: any; isBeneficiary: boolean }> = ({ user, isBeneficiary }) => {
  const qc = useQueryClient()
  const [createModal, setCreateModal] = useState(false)
  const [applyModal, setApplyModal]   = useState<OrgPost | null>(null)
  const [appsModal, setAppsModal]     = useState<OrgPost | null>(null)
  const [editModal, setEditModal]     = useState<OrgPost | null>(null)
  const [filterType, setFilterType]   = useState<PostType | ''>('')
  const [searchText, setSearchText]   = useState('')
  const [filterZone, setFilterZone]   = useState<'all' | 'specific' | ''>('')
  const [filterArea, setFilterArea]   = useState('')
  const [form, setForm]               = useState<Record<string, any>>({ zone_type: 'all', target_areas: [] })
  const [applyForm, setApplyForm]     = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    mobile: user?.mobile || '',
    cover_note: '',
  })
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [imageFile, setImageFile]   = useState<File | null>(null)

  const { data: myOrgs = [] } = useQuery<Organisation[]>({
    queryKey: ['my-organisations-all'],
    queryFn: getMyOrganisations,
    enabled: !isBeneficiary,
  })
  const approvedOrgs = myOrgs.filter(o => o.status === 'approved')
  const myOrgIds     = new Set(myOrgs.map(o => o.id))

  const { data: allPosts = [], isLoading } = useQuery<OrgPost[]>({
    queryKey: ['posts', filterType],
    queryFn: () => getPosts(filterType ? { post_type: filterType as PostType } : {}),
  })

  const posts = allPosts.filter(p => {
    if (searchText &&
        !p.title.toLowerCase().includes(searchText.toLowerCase()) &&
        !p.organisation_name.toLowerCase().includes(searchText.toLowerCase()) &&
        !p.content.toLowerCase().includes(searchText.toLowerCase())) return false
    if (filterZone && p.zone_type !== filterZone) return false
    if (filterArea && !p.target_area_names.some(a => a.toLowerCase().includes(filterArea.toLowerCase()))) return false
    return true
  })

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ApplicationStatus }) =>
      updateApplicationStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['post-applications', appsModal?.id] })
      toast.success('Status updated.')
    },
    onError: () => toast.error('Failed to update status.'),
  })

  const isMyPost = (post: OrgPost) => myOrgIds.has(post.organisation)

  const { data: applications = [], isLoading: appsLoading } = useQuery<JobApplication[]>({
    queryKey: ['post-applications', appsModal?.id],
    queryFn: () => getPostApplications(appsModal!.id),
    enabled: !!appsModal && isMyPost(appsModal),
  })

  const { data: areas = [] } = useQuery({
    queryKey: ['areas-list'],
    queryFn: () => geoApi.getAreas().then((r: any) => unwrapAreas(r.data)),
  })

  const orgOptions: SelectOption[]      = approvedOrgs.map(o => ({ value: o.id, label: o.name }))
  const postTypeOptions: SelectOption[] = [
    { value: 'job',          label: 'Job' },
    { value: 'announcement', label: 'Announcement' },
    { value: 'event',        label: 'Event' },
    { value: 'product',      label: 'Product / Service' },
  ]
  const zoneOptions: SelectOption[] = [
    { value: 'all',      label: 'All Zones' },
    { value: 'specific', label: 'Specific Zones' },
  ]

  const createMut = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('organisation', String(Number(form.organisation)))
      fd.append('post_type', form.post_type)
      fd.append('title', form.title)
      fd.append('content', form.content)
      fd.append('zone_type', form.zone_type || 'all')
      if (form.zone_type === 'specific' && Array.isArray(form.target_areas)) {
        form.target_areas.forEach((id: number) => fd.append('target_areas', String(id)))
      }
      if (imageFile) fd.append('image', imageFile)
      return createPost(fd)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] })
      toast.success('Post created!')
      setCreateModal(false); setForm({ zone_type: 'all', target_areas: [] }); setImageFile(null)
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to create post.'),
  })

  const editMut = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      if (form.title)   fd.append('title', form.title)
      if (form.content) fd.append('content', form.content)
      if (imageFile)    fd.append('image', imageFile)
      return updatePost(editModal!.id, fd)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] })
      toast.success('Post updated!')
      setEditModal(null); setForm({ zone_type: 'all', target_areas: [] })
    },
    onError: () => toast.error('Failed to update post.'),
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => deletePost(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['posts'] }); toast.success('Post deleted.') },
  })

  const applyMut = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      Object.entries(applyForm).forEach(([k, v]) => { if (v) fd.append(k, v) })
      if (resumeFile) fd.append('resume', resumeFile)
      return applyToJob(applyModal!.id, fd)
    },
    onSuccess: () => { toast.success('Application submitted!'); setApplyModal(null); setResumeFile(null) },
    onError: () => toast.error('Failed to submit application.'),
  })

  return (
    <div className="space-y-4">

      {/* Search + filter bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <div className="flex gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px] relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search posts, organisations..."
              value={searchText} onChange={e => setSearchText(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="w-40">
            <StyledSelect
              options={[
                { value: '',         label: 'All zones' },
                { value: 'all',      label: 'All zones post' },
                { value: 'specific', label: 'Specific zones' },
              ]}
              value={filterZone}
              onChange={v => setFilterZone(v as any)}
              placeholder="Zone"
            />
          </div>
          <div className="w-44">
            <input type="text" placeholder="Filter by area..."
              value={filterArea} onChange={e => setFilterArea(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          {(searchText || filterZone || filterArea) && (
            <button onClick={() => { setSearchText(''); setFilterZone(''); setFilterArea('') }}
              className="flex items-center gap-1 px-3 py-2 text-xs text-gray-500 border border-gray-300 rounded-lg hover:bg-gray-50">
              <X size={12} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Type pills + create button */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          {(['', 'job', 'announcement', 'event', 'product'] as const).map(t => (
            <button key={t} onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition
                ${filterType === t ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}>
              {t === '' ? 'All' : t === 'job' ? 'Jobs' : t === 'announcement' ? 'Announcements' : t === 'event' ? 'Events' : 'Products'}
            </button>
          ))}
        </div>
        {!isBeneficiary && approvedOrgs.length > 0 && (
          <Button size="sm" onClick={() => { setForm({ zone_type: 'all', target_areas: [] }); setCreateModal(true) }}>
            <Plus size={14} /> Create Post
          </Button>
        )}
      </div>

      {/* Posts list */}
      {isLoading ? <p className="text-sm text-gray-400">Loading posts...</p>
        : posts.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <Newspaper size={32} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-500 text-sm">No posts found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map(post => (
              <div key={post.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {post.org_logo
                      ? <img src={post.org_logo} alt="" className="w-10 h-10 rounded-lg object-cover border flex-shrink-0" />
                      : <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0"><Building2 size={18} className="text-gray-400" /></div>}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-800 text-sm">{post.title}</span>
                        {postTypeBadge(post.post_type)}
                        {post.is_edited && (
                          <span className="text-xs text-gray-400">Edited · {post.last_edited_at ? fmt(post.last_edited_at) : ''}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{post.organisation_name} · {fmt(post.created_at)}</p>
                      <p className="text-sm text-gray-600 mt-2 whitespace-pre-line">{post.content}</p>
                      {post.image_url && (
                        <img src={post.image_url} alt="" className="mt-3 rounded-lg max-h-48 object-cover border" />
                      )}
                      <div className="flex items-center gap-3 mt-3 text-xs text-gray-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <MapPin size={11} />
                          {post.zone_type === 'all' ? 'All zones' : post.target_area_names.join(', ')}
                        </span>
                        {post.post_type === 'job' && post.application_count !== null && (
                          <span className="flex items-center gap-1">
                            <Users size={11} /> {post.application_count} applicant{post.application_count !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {isMyPost(post) && (
                      <>
                        <button
                          onClick={() => { setForm({ title: post.title, content: post.content, zone_type: post.zone_type, target_areas: [] }); setEditModal(post) }}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-blue-600 transition">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => deleteMut.mutate(post.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition">
                          <Trash2 size={15} />
                        </button>
                        {post.post_type === 'job' && (
                          <button onClick={() => setAppsModal(post)}
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition">
                            <Eye size={15} />
                          </button>
                        )}
                      </>
                    )}
                    {post.post_type === 'job' && !isMyPost(post) && (
                      <Button size="sm" onClick={() => setApplyModal(post)}>Apply</Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      {/* Create post modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Create Post" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <StyledSelect label="Organisation" required options={orgOptions} value={form.organisation || ''}
              onChange={v => setForm(f => ({ ...f, organisation: v }))} placeholder="Select organisation..." />
            <StyledSelect label="Post Type" required options={postTypeOptions} value={form.post_type || ''}
              onChange={v => setForm(f => ({ ...f, post_type: v }))} placeholder="Select type..." />
          </div>
          <Input label="Title *" placeholder="Post title..."
            value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Content *</label>
            <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={4} placeholder="Write your post content..."
              value={form.content || ''} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
          </div>
          <StyledSelect label="Zone Targeting" required options={zoneOptions} value={form.zone_type || 'all'}
            onChange={v => setForm(f => ({ ...f, zone_type: v, target_areas: [] }))} placeholder="Select zone..." />
          {form.zone_type === 'specific' && (
            <MultiAreaSelect
              areas={areas as any[]}
              selected={form.target_areas || []}
              onChange={ids => setForm(f => ({ ...f, target_areas: ids }))}
              userAreaId={user?.area ? Number(user.area) : undefined}
            />
          )}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Image (optional)</label>
            <input type="file" accept="image/*" className="text-sm"
              onChange={e => setImageFile(e.target.files?.[0] || null)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button onClick={() => createMut.mutate()} loading={createMut.isPending}
              disabled={!form.organisation || !form.post_type || !form.title || !form.content}>
              Post
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit post modal */}
      {editModal && (
        <Modal open={!!editModal} onClose={() => setEditModal(null)} title="Edit Post" size="lg">
          <div className="space-y-4">
            <Input label="Title" value={form.title || ''}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Content</label>
              <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4} value={form.content || ''}
                onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Image (optional)</label>
              <input type="file" accept="image/*" className="text-sm"
                onChange={e => setImageFile(e.target.files?.[0] || null)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditModal(null)}>Cancel</Button>
              <Button onClick={() => editMut.mutate()} loading={editMut.isPending}>Save Changes</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Apply modal */}
      {applyModal && (
        <Modal open={!!applyModal} onClose={() => setApplyModal(null)} title={`Apply — ${applyModal.title}`} size="md">
          <div className="space-y-4">
            <Input label="Full Name *" value={applyForm.full_name}
              onChange={e => setApplyForm(f => ({ ...f, full_name: e.target.value }))} />
            <Input label="Email *" type="email" value={applyForm.email}
              onChange={e => setApplyForm(f => ({ ...f, email: e.target.value }))} />
            <Input label="Mobile *" value={applyForm.mobile}
              onChange={e => setApplyForm(f => ({ ...f, mobile: e.target.value }))} />
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Cover Note</label>
              <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3} placeholder="Brief note about yourself..."
                value={applyForm.cover_note}
                onChange={e => setApplyForm(f => ({ ...f, cover_note: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Resume (PDF/DOC)</label>
              <input type="file" accept=".pdf,.doc,.docx" className="text-sm"
                onChange={e => setResumeFile(e.target.files?.[0] || null)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setApplyModal(null)}>Cancel</Button>
              <Button onClick={() => applyMut.mutate()} loading={applyMut.isPending}
                disabled={!applyForm.full_name || !applyForm.email || !applyForm.mobile}>
                Submit Application
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Applicants modal */}
      {appsModal && (
        <Modal open={!!appsModal} onClose={() => setAppsModal(null)}
          title={`Applicants — ${appsModal.title}`} size="lg">
          {appsLoading
            ? <p className="text-center text-sm text-gray-400 py-6">Loading applicants...</p>
            : applications.length === 0
            ? <p className="text-center text-sm text-gray-400 py-6">No applications yet.</p>
            : (
              <div className="space-y-3">
                {applications.map(app => (
                  <div key={app.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800 text-sm">{app.full_name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{app.email} · {app.mobile}</p>
                        {app.cover_note && <p className="text-xs text-gray-600 mt-1">{app.cover_note}</p>}
                        {app.resume_url && (
                          <a href={app.resume_url} target="_blank" rel="noopener noreferrer"
                            className="text-xs text-blue-500 hover:underline mt-1 inline-block">
                            View Resume ↗
                          </a>
                        )}
                        <p className="text-xs text-gray-400 mt-1">Applied {fmt(app.applied_at)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <Badge label={app.status} variant={
                          app.status === 'shortlisted' ? 'green' :
                          app.status === 'rejected'    ? 'red'   :
                          app.status === 'reviewed'    ? 'blue'  : 'yellow'
                        } />
                        <select
                          className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                          value={app.status}
                          onChange={e => statusMut.mutate({ id: app.id, status: e.target.value as ApplicationStatus })}>
                          <option value="pending">Pending</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </Modal>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// MY APPLICATIONS TAB
// ══════════════════════════════════════════════════════════════════════════
const MyApplicationsTab: React.FC = () => {
  const { data: applications = [], isLoading } = useQuery<JobApplication[]>({
    queryKey: ['my-applications'],
    queryFn: getMyApplications,
  })

  if (isLoading) return <p className="text-sm text-gray-400">Loading...</p>

  if (applications.length === 0) return (
    <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
      <Briefcase size={32} className="mx-auto text-gray-300 mb-2" />
      <p className="text-gray-700 font-medium">No applications yet</p>
      <p className="text-sm text-gray-500 mt-1">Browse job posts and apply to see them here.</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {applications.map(app => (
        <div key={app.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-semibold text-gray-800 text-sm">{app.post_title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{app.org_name}</p>
              {app.cover_note && <p className="text-xs text-gray-500 mt-1">{app.cover_note}</p>}
            </div>
            <Badge label={app.status} variant={
              app.status === 'shortlisted' ? 'green' :
              app.status === 'rejected'    ? 'red'   :
              app.status === 'reviewed'    ? 'blue'  : 'yellow'
            } />
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
            <span>Applied {fmt(app.applied_at)}</span>
            {app.resume_url && (
              <a href={app.resume_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                View Resume
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}