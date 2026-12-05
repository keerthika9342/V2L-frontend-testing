import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './locales/en.json'
import ta from './locales/ta.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, ta: { translation: ta } },
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })

export default i18n


export type Role = 'super_admin' | 'admin' | 'leader' | 'member' | 'beneficiary'

export interface User {
  id: number
  email: string
  mobile: string
  full_name: string
  role: Role
  referral_code: string
  area: number | null
  area_name: string
  pin_code: string
  district_name: string
  state_name: string
  country_name: string
  referred_by: number | null
  referred_by_name: string
  is_active: boolean
  inactive_reason: string
  date_joined: string
  star_count: number
  tickets_rated: number
  profile_photo: string | null
}

export interface Country { id: number; name: string; code: string; is_active: boolean }
export interface State { id: number; name: string; code: string; country: number; country_name: string; is_active: boolean }
export interface District { id: number; name: string; code: string; state: number; state_name: string; is_active: boolean }
export interface Area {
  id: number; name: string; pin_code: string; district: number
  district_name: string; state_name: string; state_code: string
  country_name: string; country_code: string
  is_active: boolean; has_leader: boolean
}

export interface Department { id: number; name: string; code: string; description: string; is_active: boolean; services: Service[] }
export interface Service { id: number; name: string; code: string; department: number; department_name: string; sla_days: number; is_active: boolean }

export type TicketStatus =
  | 'pending_leader' | 'pending_member' | 'in_progress'
  | 'pending_approval' | 'resolved' | 'rejected' | 'withdrawn'

export type RaiserRole = 'beneficiary' | 'leader' | 'member'

export interface Ticket {
  id: number
  title: string
  description: string
  status: TicketStatus
  raiser_role: RaiserRole
  raised_by: number | { id: number; full_name: string; role: string }
  raised_by_name: string
  leader: number | { id: number; full_name: string } | null
  leader_name: string
  assigned_member: number | { id: number; full_name: string } | null
  assigned_member_name: string
  service: number | { id: number; name: string; department: { name: string } }
  service_name: string
  department_name: string
  area: number
  area_name: string
  created_at: string
  published_at: string | null
  sla_deadline: string | null
  is_overdue: boolean
  rating: number | null
  rejection_reason: string
  resolution_note: string
  resolution_proof_url: string | null
  rating_comment: string
  proof_url: string | null
  member_requests_count: number
}

export interface ReferralRequest {
  id: number
  full_name: string
  email: string
  mobile: string
  referrer: number
  referrer_name: string
  area: number
  area_name: string
  pin_code: string
  status: 'pending' | 'approved' | 'rejected'
  intended_role: string | null
  rejection_reason: string
  created_at: string
}

export interface NavbarPermission {
  id: number
  role: string
  tab_key: string
  tab_label: string
  can_view: boolean
  can_create: boolean
  can_edit: boolean
  can_delete: boolean
}

export interface Notification {
  id: number
  notification_type: string
  title: string
  message: string
  is_read: boolean
  ticket: number | null
  ticket_title: string
  created_at: string
}

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
}