import { useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';

import {
  Box,
  Typography,
  TextField,
  Button,
  InputAdornment,
  MenuItem,
  Menu,
  IconButton,
  CircularProgress,
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import LanguageIcon from '@mui/icons-material/Language';
import MicIcon from '@mui/icons-material/Mic';
import GroupsIcon from '@mui/icons-material/Groups';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';

/* ─── colour tokens — mirrors ProfilePage / DashboardPage ─── */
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
};


const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'te', label: 'తెలుగు' },
];

/* ─── zod schema ─── */
const schema = z.object({
  email:    z.string().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});
type FormData = z.infer<typeof schema>;

/* ══════════════════════════════════════════════════════════ */
export const LoginPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate     = useNavigate();
  const queryClient = useQueryClient();
  const setAuth      = useAuthStore(s => s.setAuth);
  const [showPw, setShowPw] = useState(false);

  /* ─── Language Menu State ─── */
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openLangMenu = Boolean(anchorEl);

  const currentLang = LANGUAGES.find(language => language.code === i18n.language.split('-')[0])?.label ?? 'English';
  const isEnglish = currentLang === 'English';

  const handleLangClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleLangClose = () => {
    setAnchorEl(null);
  };

  const changeLanguage = (langCode: string) => {
    handleLangClose();
    void i18n.changeLanguage(langCode);
  };
  /* ─────────────────────────── */

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      const res = await authApi.login(data.email, data.password);
      const { user } = res.data;

      if (['super_admin', 'admin'].includes(user.role)) {
        await authApi.logout();
        toast.error('Please use the Admin portal.');
        return;
      }

      queryClient.clear();
      setAuth(user);

      // Replaces the login page in browser history
      navigate('/app/dashboard', { replace: true });
    } catch (err: any) {
      toast.error(
        err.response?.data?.detail || (!err.response || err.response.status >= 500 ? 'Unable to reach the server. Please try again.' : t('auth.invalidCredentials'))
      );
    }
  };

  /* Dynamic Field Styles based on Language */
  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 2.5,
      bgcolor: '#fff',
      fontSize: isEnglish ? '0.95rem' : '0.8rem', 
      '& fieldset':            { borderColor: C.border },
      '&:hover fieldset':      { borderColor: C.sky },
      '&.Mui-focused fieldset':{ borderColor: C.sky, borderWidth: 2 },
    },
    '& label.Mui-focused': { color: C.sky },
    '& .MuiFormHelperText-root': { mx: 0 },
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: C.dark,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      p: { xs: 2, sm: 3 },
      /* subtle grid background */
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
        maxWidth: 960,
        borderRadius: 4,
        overflow: 'hidden',
        boxShadow: '0 32px 80px rgba(0,0,0,0.45)',
        border: `1px solid ${C.navyMid}`,
      }}>

        {/* ════════════════════════════
            LEFT — form panel
        ════════════════════════════ */}
        <Box sx={{
          width: { xs: '100%', lg: '48%' },
          bgcolor: C.bg,
          display: 'flex',
          flexDirection: 'column',
        }}>

          
          <Box sx={{
            background: `linear-gradient(120deg, ${C.navy} 0%, #1e3a5f 60%, ${C.sky} 130%)`,
            px: 4, pt: 3.5, pb: 4.5,
            position: 'relative',
            overflow: 'hidden',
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

              
              <Box>
                <Button
                  size="small"
                  startIcon={<LanguageIcon fontSize="small" />}
                  onClick={handleLangClick}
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
                  {currentLang}
                </Button>
                
                <Menu
                  anchorEl={anchorEl}
                  open={openLangMenu}
                  onClose={handleLangClose}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 1.5,
                        borderRadius: 3,
                        minWidth: 160,
                        boxShadow: '0 12px 40px rgba(15,23,42,0.15)',
                        bgcolor: '#ffffff',
                        border: '1px solid #e2e8f0',
                      }
                    }
                  }}
                >
                  {LANGUAGES.map((lang) => (
                    <MenuItem 
                      key={lang.code} 
                      onClick={() => changeLanguage(lang.code)}
                      sx={{ 
                        fontSize: '0.85rem', 
                        fontWeight: 500, 
                        color: '#1e293b',
                        py: 1.2,
                        px: 2,
                        transition: 'all 0.2s ease',
                        '&:hover': { bgcolor: '#f4f7fe', color: '#0ea5e9' } 
                      }}
                    >
                      {lang.label}
                    </MenuItem>
                  ))}
                </Menu>
              </Box>
              
            </Box>

            <Typography sx={{ 
              color: '#fff', 
              fontWeight: 800, 
              lineHeight: 1.2,
              fontSize: isEnglish ? '1.5rem' : '1.2rem' 
            }}>
              {t('auth.welcome', 'Welcome back')}
            </Typography>
            <Typography sx={{ 
              color: 'rgba(255,255,255,.6)', 
              mt: 0.5,
              fontSize: isEnglish ? '0.82rem' : '0.75rem' 
            }}>
              {t('auth.subtitle', 'Sign in to continue')}
            </Typography>
          </Box>

          
          <Box sx={{
            flex: 1,
            bgcolor: '#fff',
            px: { xs: 3, md: 4 },
            py: 3.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            mt: '-1px',
          }}>

            
            <Box>
              <Typography sx={{ 
                fontWeight: 700, color: C.text2, mb: 0.75, textTransform: 'uppercase', letterSpacing: 0.8,
                fontSize: isEnglish ? '0.75rem' : '0.65rem' 
              }}>
                 {t('auth.email', 'Email')}
              </Typography>
              <TextField
                {...register('email')}
                fullWidth
                size="small"
                placeholder="you@voice2leader.com"
                error={!!errors.email}
                helperText={errors.email?.message}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailOutlinedIcon sx={{ fontSize: 17, color: C.text4 }} />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={fieldSx}
              />
            </Box>

            
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography sx={{ 
                  fontWeight: 700, color: C.text2, textTransform: 'uppercase', letterSpacing: 0.8,
                  fontSize: isEnglish ? '0.75rem' : '0.65rem' 
                }}>
                  {t('auth.password', 'Password')}
                </Typography>
                <Link
                  to="/forgot-password"
                  style={{ 
                    color: C.sky, fontWeight: 600, textDecoration: 'none',
                    fontSize: isEnglish ? '0.75rem' : '0.7rem' 
                  }}
                >
                  {t('auth.forgetpass', 'Forgot Password')}?
                </Link>
              </Box>
              <TextField
                {...register('password')}
                fullWidth
                size="small"
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••••••"
                error={!!errors.password}
                helperText={errors.password?.message}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlinedIcon sx={{ fontSize: 17, color: C.text4 }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          edge="end"
                          onClick={() => setShowPw(v => !v)}
                          sx={{ color: C.text4, mr: 0.25 }}
                        >
                          {showPw
                            ? <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                            : <VisibilityOutlinedIcon  sx={{ fontSize: 18 }} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={fieldSx}
              />
            </Box>

            
            <Button
              onClick={handleSubmit(onSubmit)}
              variant="contained"
              fullWidth
              disabled={isSubmitting}
              sx={{
                py: 1.4,
                mt: 0.5,
                borderRadius: 2.5,
                fontWeight: 700,
                textTransform: 'none',
                background: `linear-gradient(135deg, ${C.blue} 0%, ${C.sky} 100%)`,
                boxShadow: `0 4px 18px rgba(37,99,235,.35)`,
                border: 'none',
                fontSize: isEnglish ? '0.92rem' : '0.85rem', 
                '&:hover': {
                  background: `linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%)`,
                  boxShadow: `0 6px 24px rgba(37,99,235,.5)`,
                },
                '&:disabled': { opacity: 0.6 },
              }}
            >
              {isSubmitting
                ? <CircularProgress size={22} sx={{ color: '#fff' }} />
                : t('auth.loginBtn', 'Sign In')}
            </Button>

            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ flex: 1, height: '1px', bgcolor: C.border }} />
              <Typography sx={{ color: C.text4, fontWeight: 600, fontSize: isEnglish ? '0.72rem' : '0.65rem' }}>OR</Typography>
              <Box sx={{ flex: 1, height: '1px', bgcolor: C.border }} />
            </Box>

            
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: C.text3, fontSize: isEnglish ? '0.82rem' : '0.75rem' }}>
                New here?{' '}
                <Link
                  to="/register"
                  style={{ color: C.blue, fontWeight: 700, textDecoration: 'none' }}
                >
                  Create an account
                </Link>
              </Typography>
            </Box>

            
            <Typography sx={{ color: C.text4, textAlign: 'center', mt: 'auto', fontSize: isEnglish ? '0.7rem' : '0.65rem' }}>
              By signing in you agree to our{' '}
              <Link to="/terms" style={{ color: C.text3, fontWeight: 600, textDecoration: 'none' }}>
                Terms &amp; Conditions
              </Link>
            </Typography>
          </Box>
        </Box>

        {/* ════════════════════════════
            RIGHT — Voice2Leader brand panel (STATIC - Does not change size)
        ════════════════════════════ */}
        <Box sx={{
          display: { xs: 'none', lg: 'flex' },
          width: '52%',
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
              '0%,100%': { transform: 'translateY(0px)'   },
              '50%':     { transform: 'translateY(-10px)'  },
            },
            '@keyframes waveBar': {
              '0%,100%': { transform: 'scaleY(0.4)' },
              '50%':     { transform: 'scaleY(1)'   },
            },
            '@keyframes rotateSlow': {
              '0%':   { transform: 'rotate(0deg)'   },
              '100%': { transform: 'rotate(360deg)' },
            },
            position: 'absolute', inset: 0,
          }} />

          
          <Box sx={{
            position: 'absolute',
            width: 420, height: 420,
            borderRadius: '50%',
            border: `1px solid rgba(14,165,233,.1)`,
            top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
          }} />
          <Box sx={{
            position: 'absolute',
            width: 300, height: 300,
            borderRadius: '50%',
            border: `1px solid rgba(14,165,233,.08)`,
            top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
          }} />

          
          <Box sx={{
            position: 'absolute', top: -60, right: -60,
            width: 220, height: 220, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(14,165,233,.22) 0%, transparent 70%)',
          }} />
          
          <Box sx={{
            position: 'absolute', bottom: -80, left: -40,
            width: 260, height: 260, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(37,99,235,.18) 0%, transparent 70%)',
          }} />

          
          <Box sx={{
            position: 'relative',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            mb: 4,
          }}>
            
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
              width: 80, height: 80,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${C.sky} 0%, ${C.blue} 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 40px rgba(14,165,233,.5)',
              animation: 'floatUp 3s ease-in-out infinite',
              zIndex: 2,
            }}>
              <MicIcon sx={{ color: '#fff', fontSize: 38 }} />
            </Box>
          </Box>

          
          <Box sx={{
            display: 'flex', alignItems: 'center', gap: '5px', mb: 4,
          }}>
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

          
          <Typography sx={{
            fontSize: '1.9rem', fontWeight: 900, color: '#fff',
            letterSpacing: 0.5, lineHeight: 1.1, textAlign: 'center', mb: 1,
          }}>
            Voice<Box component="span" sx={{ color: C.sky }}> 2 </Box>Leader
          </Typography>
          <Typography sx={{
            color: 'rgba(255,255,255,.55)', fontSize: '0.88rem',
            textAlign: 'center', maxWidth: 280, lineHeight: 1.6, mb: 4,
          }}>
            Empowering communities through referral, recognition & leadership.
          </Typography>

          
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
            {[
              { icon: <GroupsIcon sx={{ fontSize: 16 }} />,            label: 'Community' },
              { icon: <EmojiEventsIcon sx={{ fontSize: 16 }} />,        label: 'Recognition' },
              { icon: <RecordVoiceOverIcon sx={{ fontSize: 16 }} />,    label: 'Leadership' },
            ].map(({ icon, label }) => (
              <Box key={label} sx={{
                display: 'flex', alignItems: 'center', gap: 0.8,
                px: 2, py: 0.9,
                borderRadius: 50,
                bgcolor: 'rgba(255,255,255,.07)',
                border: '1px solid rgba(255,255,255,.13)',
                backdropFilter: 'blur(8px)',
              }}>
                <Box sx={{ color: C.sky }}>{icon}</Box>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: 'rgba(255,255,255,.8)' }}>
                  {label}
                </Typography>
              </Box>
            ))}
          </Box>

          
          <Typography sx={{
            position: 'absolute', bottom: 22,
            fontSize: '0.68rem', color: 'rgba(255,255,255,.2)',
            letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: 600,
          }}>
            voice2leader.com
          </Typography>
        </Box>

      </Box>
    </Box>
  );
};