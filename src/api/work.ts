import api from './axios'

// ── Pagination unwrap helper ───────────────────────────────────────────────
// Django REST Framework returns { count, next, previous, results: [...] }
// This helper handles both paginated and plain array responses.
const unwrap = <T>(data: any): T[] => Array.isArray(data) ? data : (data?.results ?? [])

// ── Types ──────────────────────────────────────────────────────────────────

export interface SkillCategory {
  id: number
  name: string
  is_active: boolean
  created_at: string
}

export interface UserSkill {
  id: number
  user: number
  user_name: string
  user_role: string
  profile_photo: string | null
  area_name: string | null
  pin_code: string | null
  skill: number
  skill_name: string
  description: string
  added_at: string
}

export interface OrgCategory {
  id: number
  name: string
  is_active: boolean
  created_at: string
}

export interface OrgApprovalLog {
  id: number
  actor: number
  actor_name: string
  actor_role: string
  action: 'approved' | 'rejected' | 'forwarded'
  note: string
  acted_at: string
}

export interface Organisation {
  id: number
  owner: number
  owner_name: string
  name: string
  category: number
  category_name: string
  description: string
  logo: string | null
  logo_url: string | null
  website: string
  email: string
  phone: string
  address: string
  area: number | null
  area_name: string | null
  area_pin_code: string | null
  status: 'pending' | 'approved' | 'rejected'
  current_approver: number | null
  current_approver_name: string | null
  rejection_reason: string
  approved_at: string | null
  rejected_at: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  approval_logs: OrgApprovalLog[]
}

export type PostType = 'job' | 'announcement' | 'event' | 'product'

export interface OrgPost {
  id: number
  organisation: number
  organisation_name: string
  org_logo: string | null
  post_type: PostType
  title: string
  content: string
  image: string | null
  image_url: string | null
  zone_type: 'all' | 'specific'
  target_areas: number[]
  target_area_names: string[]
  is_edited: boolean
  last_edited_at: string | null
  is_active: boolean
  created_at: string
  application_count: number | null
}

export type ApplicationStatus = 'pending' | 'reviewed' | 'shortlisted' | 'rejected'

export interface JobApplication {
  id: number
  post: number
  post_title: string
  org_name: string
  applicant: number
  applicant_name: string
  applicant_role: string
  full_name: string
  email: string
  mobile: string
  cover_note: string
  resume: string | null
  resume_url: string | null
  status: ApplicationStatus
  applied_at: string
}

// ── Skill Categories ───────────────────────────────────────────────────────

export const getSkillCategories = () =>
  api.get('/work/skill-categories/').then(r => unwrap<SkillCategory>(r.data))

// ── User Skills ────────────────────────────────────────────────────────────

export const getMySkills = () =>
  api.get('/work/my-skills/').then(r => unwrap<UserSkill>(r.data))

export const addMySkill = (data: { skill: number; description?: string }) =>
  api.post<UserSkill>('/work/my-skills/', data).then(r => r.data)

export const deleteMySkill = (skillId: number) =>
  api.delete(`/work/my-skills/${skillId}/`)

export const searchSkills = (params: {
  skill?: number
  area?: number
  pin_code?: string
}) =>
  api.get('/work/skills/search/', { params }).then(r => unwrap<UserSkill>(r.data))

// ── Org Categories ─────────────────────────────────────────────────────────

export const getOrgCategories = () =>
  api.get('/work/org-categories/').then(r => unwrap<OrgCategory>(r.data))

// ── Organisations ──────────────────────────────────────────────────────────

export const getOrganisations = () =>
  api.get('/work/organisations/').then(r => unwrap<Organisation>(r.data))

export const getPendingOrganisations = () =>
  api.get('/work/organisations/pending/').then(r => unwrap<Organisation>(r.data))

export const getMyOrganisations = () =>
  api.get('/work/my-organisations/').then(r => unwrap<Organisation>(r.data))

export const getOrganisation = (id: number) =>
  api.get<Organisation>(`/work/organisations/${id}/`).then(r => r.data)

export const createOrganisation = (data: FormData) =>
  api.post<Organisation>('/work/organisations/', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)

export const updateOrganisation = (id: number, data: FormData) =>
  api.patch<Organisation>(`/work/organisations/${id}/`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)

export const approveOrganisation = (id: number, note?: string) =>
  api.post(`/work/organisations/${id}/approve/`, { note }).then(r => r.data)

export const rejectOrganisation = (id: number, rejection_reason: string) =>
  api.post(`/work/organisations/${id}/reject/`, { rejection_reason }).then(r => r.data)

// ── Posts ──────────────────────────────────────────────────────────────────

export const getPosts = (params?: {
  org?: number
  post_type?: PostType
  area?: number
}) =>
  api.get('/work/posts/', { params }).then(r => unwrap<OrgPost>(r.data))

export const getPost = (id: number) =>
  api.get<OrgPost>(`/work/posts/${id}/`).then(r => r.data)

export const createPost = (data: FormData) =>
  api.post<OrgPost>('/work/posts/', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)

export const updatePost = (id: number, data: FormData) =>
  api.patch<OrgPost>(`/work/posts/${id}/`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)

export const deletePost = (id: number) =>
  api.delete(`/work/posts/${id}/`)

// ── Job Applications ───────────────────────────────────────────────────────

export const applyToJob = (postId: number, data: FormData) =>
  api.post<JobApplication>(`/work/posts/${postId}/apply/`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)

export const getPostApplications = (postId: number) =>
  api.get(`/work/posts/${postId}/applications/`).then(r => unwrap<JobApplication>(r.data))

export const getMyApplications = () =>
  api.get('/work/my-applications/').then(r => unwrap<JobApplication>(r.data))

export const updateApplicationStatus = (id: number, status: ApplicationStatus) =>
  api.patch(`/work/applications/${id}/status/`, { status }).then(r => r.data)