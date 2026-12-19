import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../../api/axios'
import { isRegistrationEmail } from '../../utils/registrationEmail'

import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import dayjs, { Dayjs } from 'dayjs'
import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
  InputAdornment,
  IconButton,
  CircularProgress,
  Avatar,
} from '@mui/material'

import {
  Language as LanguageIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Lock as LockIcon,
  Cake as CakeIcon,
  CalendarMonth as CalendarIcon,
  LocationOn as LocationIcon,
  Contacts as ContactsIcon,
  Home as HomeIcon,
  CloudUpload as UploadIcon,
  Badge as BadgeIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material'

import MicIcon from '@mui/icons-material/Mic'
import GroupsIcon from '@mui/icons-material/Groups'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'

const isValidIndianMobile = (value: string) => /^[6-9][0-9]{9}$/.test(value) && value.length === 10
const mobileDraftError = (value: string): string => {
  if (/[^0-9]/.test(value)) return 'Use digits only (0–9).'
  if (value.length > 10) return 'Only 10 digits are allowed.'
  if (value && !/^[6-9]/.test(value)) return 'Mobile number must start with 6, 7, 8 or 9.'
  return ''
}
const mobileFormatError = 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.'

interface StyledDatePickerProps {
  value: Date | string | null;
  onChange: (date: Date | null) => void;
  name?: string;
  minYear?: number;
  maxYear?: number;
  label?: string;
}

export const StyledDatePicker: React.FC<StyledDatePickerProps> = ({
  value,
  onChange,
  minYear,
  maxYear,
  label
}) => {
  const parsedValue = value ? dayjs(value) : null;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        label={label}
        value={parsedValue}
        onChange={(newValue: Dayjs | null) => onChange(newValue ? newValue.toDate() : null)}
        minDate={minYear ? dayjs().year(minYear).startOf('year') : undefined}
        maxDate={maxYear ? dayjs().year(maxYear).endOf('year') : undefined}
        slotProps={{
          textField: {
            size: 'small',
            fullWidth: true,
            sx: {
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                backgroundColor: '#f8fafc',
                '& fieldset': { borderColor: '#e2e8f0' },
                '&:hover fieldset': { borderColor: '#cbd5e1' },
                '&.Mui-focused fieldset': { borderColor: '#0ea5e9', borderWidth: '1px' },
              },
              '& .MuiInputLabel-root': { color: '#64748b', fontSize: '0.9rem' }
            },
          }
        }}
      />
    </LocalizationProvider>
  );
};

/* ─── colour tokens ─── */
const C = {
  navy:    '#1a2234',
  navyMid: '#27354f',
  blue:    '#2563eb',
  sky:     '#0ea5e9',
  dark:    '#0f172a',
  text1:   '#334155',
  text2:   '#475569',
  text3:   '#64748b',
  text4:   '#94a3b8',
  border:  '#e2e8f0',
  bg:      '#f4f7fe',
}

/* ─── shared field sx ─── */
const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2.5,
    bgcolor: '#fff',
    '& fieldset':             { borderColor: C.border },
    '&:hover fieldset':       { borderColor: C.sky },
    '&.Mui-focused fieldset': { borderColor: C.sky, borderWidth: 2 },
  },
  '& label.Mui-focused': { color: C.sky },
  '& .MuiFormHelperText-root': { mx: 0 },
  '& .MuiSelect-icon': { color: C.text4 },
  '& .MuiSelect-select': { color: C.text1 },
}

const multilineSx = {
  ...fieldSx,
  '& .MuiOutlinedInput-root': {
    ...fieldSx['& .MuiOutlinedInput-root'],
    borderRadius: 2,
  },
}

/* ─── shared Menu props for all Select fields ─── */
const selectMenuProps = {
  slotProps:{
    paper: {
      sx: {
        mt: 0.5,
        borderRadius: 2.5,
        border: `1px solid ${C.border}`,
        boxShadow: '0 8px 32px rgba(15,23,42,0.12)',
        maxHeight: 300,
        '& .MuiMenuItem-root': {
          fontSize: '0.84rem',
          color: C.text1,
          px: 2,
          py: 1,
          borderRadius: 1.5,
          mx: 0.5,
          '&:hover': {
            bgcolor: `rgba(14,165,233,0.08)`,
            color: C.sky,
          },
          '&.Mui-selected': {
            bgcolor: `rgba(37,99,235,0.1)`,
            color: C.blue,
            fontWeight: 700,
            '&:hover': { bgcolor: `rgba(14,165,233,0.14)` },
          },
        },
        '& .MuiMenuItem-root[aria-disabled="true"]': {
          color: C.text4,
          fontSize: '0.8rem',
        },
      },
    },
  }
}

/* ─── section divider ─── */
const SectionLabel: React.FC<{ icon: React.ReactNode; label: string }> = ({ icon, label }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
    <Box sx={{ color: C.text4, display: 'flex', alignItems: 'center' }}>{icon}</Box>
    <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: C.text3, textTransform: 'uppercase', letterSpacing: 1.4 }}>
      {label}
    </Typography>
    <Box sx={{ flex: 1, height: '1px', bgcolor: C.border }} />
  </Box>
)

/* ─── field label ─── */
const FieldLabel: React.FC<{ text: string }> = ({ text }) => (
  <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: C.text2, mb: 0.6, textTransform: 'uppercase', letterSpacing: 0.8 }}>
    {text}
  </Typography>
)

/* ══════════════════════════════════════════════════════════ */
export const RegisterPage: React.FC = () => {
  const { t, i18n } = useTranslation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  
  const refCode = searchParams.get('ref') ?? ''
  
  const [referrerInfo, setReferrerInfo] = useState<any>(null)
  const [validating, setValidating] = useState(true)
  const [error, setError] = useState('')
  const [areas, setAreas] = useState<any[]>([])
  const [selectedArea, setSelectedArea] = useState('')
  
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [idFileName, setIdFileName] = useState<string | null>(null)
  const [showPw, setShowPw]         = useState(false)
  const [showCpw, setShowCpw]       = useState(false)
  const [dob, setDob] = useState<Date | null>(null)

  const rejectedMobileInput = useRef('')
  const { register, control, trigger, handleSubmit, formState: { isSubmitting }, setValue } = useForm()

  const isAdminReferrer = referrerInfo?.referrer_role === 'admin' || referrerInfo?.referrer_role === 'super_admin'

  useEffect(() => {
    if (!refCode) { setError('No referral code provided.'); setValidating(false); return }
    api.get(`/referrals/validate/?code=${refCode}`)
      .then(r => { 
        setReferrerInfo(r.data)
        setValidating(false)
        
        if (r.data.referrer_role === 'admin' || r.data.referrer_role === 'super_admin') {
          api.get('/geo/areas/?is_active=true').then(res => {
            setAreas(res.data?.results ?? res.data ?? [])
          })
        }
      })
      .catch(e => { setError(e.response?.data?.detail || 'Invalid referral link.'); setValidating(false) })
  }, [refCode])

  /* ── API logic ── */
  const onSubmit = async (data: any) => {
    try {
      const formData = new FormData()
      formData.append('referrer_code', refCode)

      
      const textFields = ['full_name','email','mobile','password','confirm_password','age','gender','blood_group','street','address','primary_contact']
      textFields.forEach(k => { if (data[k]) formData.append(k, k === 'email' ? String(data[k]).trim() : data[k]) })

      
      if (data.dob) {
        const d = new Date(data.dob)
        const yyyy = d.getFullYear()
        const mm = String(d.getMonth() + 1).padStart(2, '0')
        const dd = String(d.getDate()).padStart(2, '0')
        formData.append('dob', `${yyyy}-${mm}-${dd}`)
      }

      
      if (data.profile_photo?.[0]) formData.append('profile_photo', data.profile_photo[0])
      if (data.id_proof?.[0]) formData.append('id_proof', data.id_proof[0])

      
      if (isAdminReferrer && selectedArea) {
        formData.append('area', selectedArea)
      }

      await api.post('/referrals/register/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      
      toast.success('Registration submitted! Please wait for approval.')
      navigate('/login')
    } catch (e: any) {
      const errs = e.response?.data
      if (typeof errs === 'object') {
        Object.entries(errs).forEach(([k, v]) => toast.error(`${k}: ${v}`))
      } else {
        toast.error('Registration failed.')
      }
    }
  }

  /* ── Safe ref destructuring for file inputs ── */
  const profilePhotoReg = register('profile_photo')
  const idProofReg = register('id_proof')

  /* ── Loading state ── */
  if (validating) return (
    <Box sx={{
      height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      bgcolor: C.dark,
      backgroundImage: `
        linear-gradient(rgba(14,165,233,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(14,165,233,0.04) 1px, transparent 1px)
      `,
      backgroundSize: '48px 48px',
    }}>
      <CircularProgress sx={{ color: C.sky }} />
    </Box>
  )

  /* ── Error state ── */
  if (error) return (
    <Box sx={{
      height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      bgcolor: C.dark,
      backgroundImage: `
        linear-gradient(rgba(14,165,233,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(14,165,233,0.04) 1px, transparent 1px)
      `,
      backgroundSize: '48px 48px',
      p: 3,
    }}>
      <Box sx={{
        bgcolor: '#fff',
        borderRadius: 4,
        p: 5, maxWidth: 400, width: '100%', textAlign: 'center',
        boxShadow: '0 32px 80px rgba(0,0,0,0.45)',
        border: `1px solid ${C.navyMid}`,
      }}>
        <Typography sx={{ fontSize: '3rem', mb: 2 }}>⚠️</Typography>
        <Typography sx={{ fontWeight: 800, color: C.text1, fontSize: '1.1rem', mb: 1 }}>Invalid Referral</Typography>
        <Typography sx={{ color: C.text3, mb: 3 }}>{error}</Typography>
        <Button
          onClick={() => navigate('/login')}
          variant="contained"
          sx={{
            borderRadius: 2.5, textTransform: 'none', fontWeight: 700,
            px: 3, py: 1.2,
            background: `linear-gradient(135deg, ${C.blue} 0%, ${C.sky} 100%)`,
            boxShadow: `0 4px 18px rgba(37,99,235,.35)`,
            '&:hover': { background: `linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%)` },
          }}
        >
          {t('common.back', 'Go to Login')}
        </Button>
      </Box>
    </Box>
  )

  /* ══ Main register page ══ */
  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: C.dark,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      p: { xs: 2, sm: 3 },
      backgroundImage: `
        linear-gradient(rgba(14,165,233,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(14,165,233,0.04) 1px, transparent 1px)
      `,
      backgroundSize: '48px 48px',
    }}>

      
      <Box sx={{
        display: 'flex',
        flexDirection: { xs: 'column', lg: 'row' },
        width: '100%',
        maxWidth: 1020,
        borderRadius: 4,
        overflow: 'hidden',
        boxShadow: '0 32px 80px rgba(0,0,0,0.45)',
        border: `1px solid ${C.navyMid}`,
        my: 2,
      }}>

        {/* ════════════════════════════
            LEFT — scrollable form panel
        ════════════════════════════ */}
        <Box sx={{
          width: { xs: '100%', lg: '58%' },
          bgcolor: C.bg,
          display: 'flex',
          flexDirection: 'column',
          maxHeight: { lg: '124vh' },
          overflowY: { lg: 'auto' },
          '&::-webkit-scrollbar': { width: 4 },
          '&::-webkit-scrollbar-track': { background: 'transparent' },
          '&::-webkit-scrollbar-thumb': { background: C.text4, borderRadius: 2 },
        }}>

          
          <Box sx={{
            background: `linear-gradient(120deg, ${C.navy} 0%, #1e3a5f 60%, ${C.sky} 130%)`,
            px: 4, pt: 3.5, pb: 4.5,
            position: 'relative',
            overflow: 'hidden',
            flexShrink: 0,
          }}>
            <Box sx={{ position: 'absolute', top: -24, right: -24, width: 120, height: 120, borderRadius: '50%', bgcolor: 'rgba(14,165,233,.12)' }} />
            <Box sx={{ position: 'absolute', bottom: -32, right: 80, width: 80, height: 80, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.05)' }} />

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                <Box sx={{
                  width: 34, height: 34,
                  bgcolor: 'rgba(255,255,255,.15)',
                  border: '1px solid rgba(255,255,255,.25)',
                  borderRadius: 2,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backdropFilter: 'blur(8px)',
                }}>
                  <MicIcon sx={{ color: '#fff', fontSize: 18 }} />
                </Box>
                <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '0.95rem', letterSpacing: 0.3 }}>
                  Voice<Box component="span" sx={{ color: C.sky }}> 2 </Box>Leader
                </Typography>
              </Box>

              <Button
                size="small"
                startIcon={<LanguageIcon fontSize="small" />}
                onClick={() => i18n.changeLanguage(i18n.language === 'en' ? 'ta' : 'en')}
                sx={{
                  bgcolor: 'rgba(255,255,255,.12)',
                  border: '1px solid rgba(255,255,255,.22)',
                  color: '#fff',
                  textTransform: 'none',
                  borderRadius: 50,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  backdropFilter: 'blur(6px)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,.22)' },
                }}
              >
                {i18n.language === 'en' ? 'தமிழ்' : 'English'}
              </Button>
            </Box>

            <Typography sx={{ color: 'rgba(255,255,255,.6)', fontSize: '0.7rem', fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', mb: 0.6 }}>
              Member Portal
            </Typography>
            <Typography variant="h5" sx={{ color: '#fff', fontWeight: 800, lineHeight: 1.2 }}>
              {t('auth.registerTitle', 'Create your account')}
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,.6)', fontSize: '0.82rem', mt: 0.5 }}>
              Fill in your details to complete registration.
            </Typography>
          </Box>

          
          <Box
            component="form"
            onSubmit={handleSubmit(onSubmit)}
            sx={{
              flex: 1,
              bgcolor: '#fff',
              px: { xs: 3, md: 4 },
              py: 3.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              mt: '-1px',
            }}
          >

            
            {isAdminReferrer && (
              <>
                <SectionLabel icon={<LocationIcon sx={{ fontSize: 13 }} />} label="Area Assignment" />
                <Box sx={{ mb: 1 }}>
                  <FieldLabel text="Select your area" />
                  <TextField fullWidth size="small" select value={selectedArea}
                    onChange={e => setSelectedArea(e.target.value)} sx={fieldSx}
                    slotProps={{ select: { MenuProps: selectMenuProps } }}>
                    <MenuItem value="" disabled>Select area...</MenuItem>
                    {areas.map((a: any) => (
                      <MenuItem key={a.id} value={a.id}>
                        {a.name} ({a.pin_code}) — {a.district_name}, {a.state_name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
              </>
            )}

            
            <SectionLabel icon={<PersonIcon sx={{ fontSize: 13 }} />} label="Personal Info" />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <Box>
                <FieldLabel text={t('auth.fullName', 'Full Name')} />
                <TextField fullWidth size="small" placeholder="John Doe"
                  {...register('full_name')} required
                  slotProps={{ input: { startAdornment: <InputAdornment position="start"><PersonIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment> } }}
                  sx={fieldSx} />
              </Box>

              <Box>
                <FieldLabel text={t('auth.email', 'Email')} />
                <Controller name="email" control={control} defaultValue=""
                  rules={{ required: 'Email is required', validate: value => isRegistrationEmail(String(value ?? '')) || 'Enter a valid email address' }}
                  render={({ field, fieldState }) => (
                    <TextField fullWidth size="small" type="email" placeholder="you@email.com" required
                      name={field.name} value={field.value ?? ''} inputRef={field.ref}
                      onChange={e => { field.onChange(e.target.value); void trigger('email') }}
                      onBlur={() => { field.onBlur(); void trigger('email') }}
                      error={!!fieldState.error} helperText={fieldState.error?.message}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start"><EmailIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment> } }}
                      sx={fieldSx} />
                  )} />
              </Box>

              <Box>
                <FieldLabel text="Age" />
                <TextField fullWidth size="small" type="number" placeholder="25"
                  {...register('age')}
                  slotProps={{ input: { startAdornment: <InputAdornment position="start"><CakeIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment> } }}
                  sx={fieldSx} />
              </Box>

              <Box>
                <FieldLabel text="Date of Birth" />
                <StyledDatePicker
                  value={dob}
                  onChange={(val: Date | null) => { 
                    setDob(val); 
                    setValue('dob', val); 
                  }}
                  name="dob"
                  maxYear={new Date().getFullYear()} 
                  minYear={new Date().getFullYear() - 100}
                />
              </Box>

              <Box>
                <FieldLabel text="Gender" />
                <TextField fullWidth size="small" select defaultValue=""
                  {...register('gender')} sx={fieldSx}
                  slotProps={{ select: { MenuProps: selectMenuProps } }}>
                  <MenuItem value="" disabled>Select gender</MenuItem>
                  {[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'O', label: 'Other' }]
                    .map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                </TextField>
              </Box>

              <Box>
                <FieldLabel text="Blood Group" />
                <TextField fullWidth size="small" select defaultValue=""
                  {...register('blood_group')} sx={fieldSx}
                  slotProps={{ select: { MenuProps: selectMenuProps } }}>
                  <MenuItem value="" disabled>Select blood group</MenuItem>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(b =>
                    <MenuItem key={b} value={b}>{b}</MenuItem>)}
                </TextField>
              </Box>
            </Box>

            
            <SectionLabel icon={<PhoneIcon sx={{ fontSize: 13 }} />} label="Contact" />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <Box>
                <FieldLabel text={t('auth.mobile', 'Mobile')} />
                <Controller name="mobile" control={control} defaultValue=""
                  rules={{ validate: value => rejectedMobileInput.current
                    ? `${rejectedMobileInput.current} Edit the number to continue.`
                    : isValidIndianMobile(String(value ?? '')) || mobileFormatError }}
                  render={({ field, fieldState }) => (
                    <TextField fullWidth size="small" type="tel" placeholder="9876543210" required
                      name={field.name} value={field.value ?? ''} inputRef={field.ref}
                      onChange={e => {
                        const value = e.target.value
                        const rejected = mobileDraftError(value)
                        rejectedMobileInput.current = rejected
                        // Reject the whole invalid edit/paste; do not silently shorten a number.
                        if (!rejected) field.onChange(value)
                        void trigger('mobile')
                      }}
                      onBlur={() => { field.onBlur(); void trigger('mobile') }}
                      error={!!fieldState.error} helperText={fieldState.error?.message}
                      slotProps={{ htmlInput: { inputMode: 'numeric' }, input: { startAdornment: <InputAdornment position="start"><PhoneIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment> } }}
                      sx={fieldSx} />
                  )} />
              </Box>

              <Box>
                <FieldLabel text="Primary Contact" />
                <TextField fullWidth size="small" placeholder="Alternate number"
                  {...register('primary_contact')}
                  slotProps={{ input: { startAdornment: <InputAdornment position="start"><ContactsIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment> } }}
                  sx={fieldSx} />
              </Box>
            </Box>

            
            <SectionLabel icon={<LocationIcon sx={{ fontSize: 13 }} />} label="Address" />

            <Box>
              <FieldLabel text="Street" />
              <TextField fullWidth size="small" placeholder="123 Main Street"
                {...register('street')}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><HomeIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment> } }}
                sx={fieldSx} />
            </Box>

            <Box>
              <FieldLabel text="Full Address" />
              <TextField fullWidth size="small" multiline minRows={2} placeholder="City, State, ZIP"
                {...register('address')} sx={multilineSx} />
            </Box>

            
            <SectionLabel icon={<LockIcon sx={{ fontSize: 13 }} />} label="Security" />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <Box>
                <FieldLabel text={t('auth.password', 'Password')} />
                <TextField fullWidth size="small" type={showPw ? 'text' : 'password'} placeholder="••••••••••"
                  {...register('password')} required
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><LockIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment>,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" edge="end" onClick={() => setShowPw(v => !v)} sx={{ color: C.text4, mr: 0.25 }}>
                            {showPw ? <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} /> : <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={fieldSx} />
              </Box>

              <Box>
                <FieldLabel text={t('auth.confirmPassword', 'Confirm Password')} />
                <TextField fullWidth size="small" type={showCpw ? 'text' : 'password'} placeholder="••••••••••"
                  {...register('confirm_password')} required
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><LockIcon sx={{ fontSize: 16, color: C.text4 }} /></InputAdornment>,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" edge="end" onClick={() => setShowCpw(v => !v)} sx={{ color: C.text4, mr: 0.25 }}>
                            {showCpw ? <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} /> : <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={fieldSx} />
              </Box>
            </Box>

            
            <SectionLabel icon={<BadgeIcon sx={{ fontSize: 13 }} />} label="Documents" />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>

              
              <Box>
                <FieldLabel text="Profile Photo" />
                <Box
                  component="label"
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 1.5,
                    borderRadius: 2.5,
                    bgcolor: '#fff',
                    border: photoPreview ? `2px solid ${C.sky}` : `1px solid ${C.border}`,
                    px: 2, py: 1.1, cursor: 'pointer',
                    transition: 'border .2s',
                    '&:hover': { borderColor: C.sky },
                  }}
                >
                  {photoPreview
                    ? <Avatar src={photoPreview} sx={{ width: 24, height: 24, border: `2px solid ${C.sky}` }} />
                    : <UploadIcon sx={{ fontSize: 17, color: C.text4 }} />}
                  <Typography sx={{ fontSize: '0.8rem', color: photoPreview ? C.blue : C.text3, fontWeight: 600 }}>
                    {photoPreview ? 'Photo selected ✓' : 'Upload photo'}
                  </Typography>
                  <input 
                    type="file" 
                    accept="image/*" 
                    hidden
                    name={profilePhotoReg.name}
                    ref={profilePhotoReg.ref}
                    onBlur={profilePhotoReg.onBlur}
                    onChange={e => {
                      profilePhotoReg.onChange(e)
                      if (e.target.files?.[0]) setPhotoPreview(URL.createObjectURL(e.target.files[0]))
                    }}
                  />
                </Box>
              </Box>

              
              <Box>
                <FieldLabel text="ID Proof" />
                <Box
                  component="label"
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 1.5,
                    borderRadius: 2.5,
                    bgcolor: '#fff',
                    border: idFileName ? `2px solid ${C.sky}` : `1px solid ${C.border}`,
                    px: 2, py: 1.1, cursor: 'pointer',
                    transition: 'border .2s',
                    '&:hover': { borderColor: C.sky },
                  }}
                >
                  <BadgeIcon sx={{ fontSize: 17, color: idFileName ? C.sky : C.text4 }} />
                  <Typography sx={{ fontSize: '0.8rem', color: idFileName ? C.blue : C.text3, fontWeight: 600 }}>
                    {idFileName ? `${idFileName} ✓` : 'Upload ID proof'}
                  </Typography>
                  <input 
                    type="file" 
                    hidden
                    name={idProofReg.name}
                    ref={idProofReg.ref}
                    onBlur={idProofReg.onBlur}
                    onChange={e => { 
                      idProofReg.onChange(e)
                      if (e.target.files?.[0]) setIdFileName(e.target.files[0].name) 
                    }}
                  />
                </Box>
              </Box>
            </Box>

            
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={isSubmitting}
              sx={{
                py: 1.4,
                mt: 1,
                borderRadius: 2.5,
                fontWeight: 700,
                textTransform: 'none',
                fontSize: '0.92rem',
                background: `linear-gradient(135deg, ${C.blue} 0%, ${C.sky} 100%)`,
                boxShadow: `0 4px 18px rgba(37,99,235,.35)`,
                border: 'none',
                '&:hover': {
                  background: `linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%)`,
                  boxShadow: `0 6px 24px rgba(37,99,235,.5)`,
                },
                '&:disabled': { opacity: 0.6 },
              }}
            >
              {isSubmitting
                ? <CircularProgress size={22} sx={{ color: '#fff' }} />
                : t('common.submit', 'Create Account')}
            </Button>

            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ flex: 1, height: '1px', bgcolor: C.border }} />
              <Typography sx={{ fontSize: '0.72rem', color: C.text4, fontWeight: 600 }}>OR</Typography>
              <Box sx={{ flex: 1, height: '1px', bgcolor: C.border }} />
            </Box>

            
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: C.text3, fontSize: '0.82rem' }}>
                Already have an account?{' '}
                <Link to="/login" style={{ color: C.blue, fontWeight: 700, textDecoration: 'none' }}>
                  Sign in
                </Link>
              </Typography>
            </Box>

            
            <Typography sx={{ fontSize: '0.7rem', color: C.text4, textAlign: 'center', mt: 'auto', pb: 1 }}>
              By registering you agree to our{' '}
              <Link to="/terms" style={{ color: C.text3, fontWeight: 600, textDecoration: 'none' }}>
                Terms &amp; Conditions
              </Link>
            </Typography>
          </Box>
        </Box>

        {/* ════════════════════════════
            RIGHT — referrer / brand panel
        ════════════════════════════ */}
        <Box sx={{
          display: { xs: 'none', lg: 'flex' },
          width: '42%',
          background: `linear-gradient(140deg, ${C.navy} 0%, ${C.navyMid} 50%, #0c2340 100%)`,
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          p: 5,
        }}>
          
          <Box sx={{
            '@keyframes ripple': {
              '0%':   { transform: 'scale(1)',   opacity: 0.6 },
              '100%': { transform: 'scale(2.8)', opacity: 0   },
            },
            '@keyframes floatUp': {
              '0%,100%': { transform: 'translateY(0px)'  },
              '50%':     { transform: 'translateY(-10px)' },
            },
            '@keyframes waveBar': {
              '0%,100%': { transform: 'scaleY(0.4)' },
              '50%':     { transform: 'scaleY(1)'   },
            },
            position: 'absolute', inset: 0,
          }} />

          
          <Box sx={{ position: 'absolute', width: 420, height: 420, borderRadius: '50%', border: `1px solid rgba(14,165,233,.1)`, top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }} />
          <Box sx={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', border: `1px solid rgba(14,165,233,.08)`, top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }} />

          
          <Box sx={{ position: 'absolute', top: -60, right: -60, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(14,165,233,.22) 0%, transparent 70%)' }} />
          <Box sx={{ position: 'absolute', bottom: -80, left: -40, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(37,99,235,.18) 0%, transparent 70%)' }} />

          
          {referrerInfo && (
            <Box sx={{
              width: '100%', mb: 4,
              bgcolor: 'rgba(255,255,255,.07)',
              border: '1px solid rgba(255,255,255,.14)',
              borderRadius: 3,
              p: 2.5,
              backdropFilter: 'blur(8px)',
            }}>
              <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: 'rgba(255,255,255,.4)', letterSpacing: 1.4, textTransform: 'uppercase', mb: 1.5 }}>
                Referred by
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                <Avatar sx={{ width: 38, height: 38, bgcolor: `${C.blue}88`, border: `2px solid rgba(255,255,255,.25)`, fontWeight: 700, fontSize: '0.9rem' }}>
                  {referrerInfo.referrer_name?.[0]?.toUpperCase()}
                </Avatar>
                <Box>
                  <Typography sx={{ fontWeight: 700, color: '#fff', fontSize: '0.88rem', lineHeight: 1.2 }}>
                    {referrerInfo.referrer_name}
                  </Typography>
                  <Typography sx={{ fontSize: '0.7rem', color: 'rgba(255,255,255,.5)', textTransform: 'capitalize' }}>
                    {referrerInfo.referrer_role}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                <CheckIcon sx={{ fontSize: 13, color: '#4ade80' }} />
                <Typography sx={{ fontSize: '0.72rem', color: '#4ade80', fontWeight: 600 }}>Verified referral code</Typography>
              </Box>

              
              {!isAdminReferrer && referrerInfo?.area && (
                <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid rgba(255,255,255,.1)' }}>
                  <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: 'rgba(255,255,255,.4)', letterSpacing: 1.2, textTransform: 'uppercase', mb: 1.2 }}>
                    Your Area
                  </Typography>
                  {[
                    { label: 'Country',  value: referrerInfo.area.country },
                    { label: 'State',    value: referrerInfo.area.state },
                    { label: 'District', value: referrerInfo.area.district },
                    { label: 'Area',     value: `${referrerInfo.area.name} (${referrerInfo.area.pin_code})` },
                  ].map(({ label, value }) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', pb: 0.8, mb: 0.8, borderBottom: '1px solid rgba(255,255,255,.08)' }}>
                      <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,.45)' }}>{label}</Typography>
                      <Typography sx={{ fontSize: '0.76rem', color: '#fff', fontWeight: 600 }}>{value}</Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )}

          
          <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3 }}>
            {[0, 0.5, 1].map((delay, i) => (
              <Box key={i} sx={{
                position: 'absolute',
                width: 80 + i * 30, height: 80 + i * 30,
                borderRadius: '50%',
                border: `2px solid rgba(14,165,233,${0.5 - i * 0.15})`,
                animation: `ripple 2.4s ease-out ${delay}s infinite`,
              }} />
            ))}
            <Box sx={{
              width: 72, height: 72, borderRadius: '50%',
              background: `linear-gradient(135deg, ${C.sky} 0%, ${C.blue} 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 40px rgba(14,165,233,.5)',
              animation: 'floatUp 3s ease-in-out infinite',
              zIndex: 2,
            }}>
              <MicIcon sx={{ color: '#fff', fontSize: 34 }} />
            </Box>
          </Box>

          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px', mb: 3 }}>
            {[0.1, 0.3, 0, 0.2, 0.4, 0.1, 0.3, 0.5, 0.2, 0, 0.4, 0.1].map((delay, i) => (
              <Box key={i} sx={{
                width: 4, borderRadius: 2,
                height: 8 + (i % 5) * 6,
                bgcolor: i % 3 === 0 ? C.sky : 'rgba(14,165,233,.45)',
                animation: `waveBar 1.1s ease-in-out ${delay}s infinite`,
                transformOrigin: 'bottom',
              }} />
            ))}
          </Box>

          
          <Typography sx={{ fontSize: '1.7rem', fontWeight: 900, color: '#fff', letterSpacing: 0.5, lineHeight: 1.1, textAlign: 'center', mb: 1 }}>
            Voice<Box component="span" sx={{ color: C.sky }}> 2 </Box>Leader
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,.55)', fontSize: '0.84rem', textAlign: 'center', maxWidth: 260, lineHeight: 1.6, mb: 3 }}>
            Empowering communities through referral, recognition &amp; leadership.
          </Typography>

          
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
            {[
              { icon: <GroupsIcon sx={{ fontSize: 16 }} />,         label: 'Community'   },
              { icon: <EmojiEventsIcon sx={{ fontSize: 16 }} />,    label: 'Recognition' },
              { icon: <RecordVoiceOverIcon sx={{ fontSize: 16 }} />, label: 'Leadership'  },
            ].map(({ icon, label }) => (
              <Box key={label} sx={{
                display: 'flex', alignItems: 'center', gap: 0.8,
                px: 2, py: 0.9, borderRadius: 50,
                bgcolor: 'rgba(255,255,255,.07)',
                border: '1px solid rgba(255,255,255,.13)',
                backdropFilter: 'blur(8px)',
              }}>
                <Box sx={{ color: C.sky }}>{icon}</Box>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: 'rgba(255,255,255,.8)' }}>{label}</Typography>
              </Box>
            ))}
          </Box>

          
          <Typography sx={{ position: 'absolute', bottom: 22, fontSize: '0.68rem', color: 'rgba(255,255,255,.2)', letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: 600 }}>
            voice2leader.com
          </Typography>
        </Box>

      </Box>
    </Box>
  )
}