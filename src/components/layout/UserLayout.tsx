import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api/auth';
import { notificationsApi } from '../../api/notifications';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import MicIcon from '@mui/icons-material/Mic';
import WorkIcon from '@mui/icons-material/Work'
import ApartmentIcon from '@mui/icons-material/Apartment'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import DescriptionIcon from '@mui/icons-material/Description';


import {
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Avatar,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  Drawer,
  useTheme,
  useMediaQuery,
  InputBase,
  Paper,
  Button,
  Menu,
  MenuItem,
  Dialog,
  DialogContent,
  DialogActions,
  CircularProgress
} from '@mui/material';


import DashboardIcon from '@mui/icons-material/Dashboard';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PersonIcon from '@mui/icons-material/Person';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import SearchIcon from '@mui/icons-material/Search';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import HelpIcon from '@mui/icons-material/Help';
import LanguageIcon from '@mui/icons-material/Language';


const allNavItems = [
  { key: 'dashboard',     icon: DashboardIcon,          path: '/app/dashboard',     roles: ['leader', 'member', 'beneficiary'] },
  { key: 'tickets',       icon: ConfirmationNumberIcon,  path: '/app/tickets',       roles: ['leader', 'member', 'beneficiary'] },
  { key: 'esevai',        icon: DescriptionIcon,         path: '/app/esevai/services', roles: ['leader', 'beneficiary'] },
  { key: 'esevai_applications', icon: DescriptionIcon,   path: '/app/esevai/applications', roles: ['leader', 'member', 'beneficiary'] },
  { key: 'games',         icon: EmojiEventsIcon,         path: '/app/games',         roles: ['leader', 'member', 'beneficiary'] },
  { key: 'game_admin',    icon: EmojiEventsIcon,         path: '/app/games/admin',   roles: ['admin', 'super_admin'] },
  { key: 'referrals',     icon: AccountTreeIcon,         path: '/app/referrals',     roles: ['leader', 'member'] },
  { key: 'work',          icon: WorkIcon,                path: '/app/work',          roles: ['leader', 'member', 'beneficiary'] },
  { key: 'org_approvals', icon: ApartmentIcon,           path: '/app/org-approvals', roles: ['leader'] },
  { key: 'notifications', icon: NotificationsIcon,       path: '/app/notifications', roles: ['leader', 'member', 'beneficiary'] },
  { key: 'profile',       icon: PersonIcon,              path: '/app/profile',       roles: ['leader', 'member', 'beneficiary'] },
]

const drawerWidth = 260;
const collapsedWidth = 80;


const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'te', label: 'తెలుగు' },
];

export const UserLayout: React.FC = () => {
  
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useLocation();
  
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  /* ─── Language Menu State & Logic ─── */
  const [anchorElLang, setAnchorElLang] = useState<null | HTMLElement>(null);
  const openLangMenu = Boolean(anchorElLang);

  const activeLanguageCode = (i18n.resolvedLanguage || i18n.language || 'en')
    .split('-')[0];
  const currentLanguage =
    LANGUAGES.find(language => language.code === activeLanguageCode) ?? LANGUAGES[0];
  const isEnglish = currentLanguage.code === 'en';

  const handleLangClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElLang(event.currentTarget);
  };

  const handleLangClose = () => {
    setAnchorElLang(null);
  };

  const changeLanguage = async (langCode: string) => {
    handleLangClose();

    try {
      await i18n.changeLanguage(langCode);
      localStorage.setItem('i18nextLng', langCode);
    } catch (error) {
      console.error('Unable to change application language.', error);
    }
  };
  /* ─────────────────────────────────── */

  const { data: unreadData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => notificationsApi.unreadCount().then(r => r.data),
    enabled: !isLoggingOut && !!user,
    refetchInterval: isLoggingOut ? false : 30000,
  });

  const navItems = allNavItems.filter(item => item.roles.includes(user?.role ?? ''));

  const handleDrawerToggle = () => {
    if (isDesktop) {
      setDesktopCollapsed(!desktopCollapsed);
    } else {
      setMobileOpen(!mobileOpen);
    }
  };

  const handleLogoutRequest = () => {
    setLogoutDialogOpen(true);

    // Close the mobile sidebar so the confirmation dialog is clearly visible.
    if (!isDesktop) {
      setMobileOpen(false);
    }
  };

  const handleLogoutDialogClose = () => {
    if (!isLoggingOut) {
      setLogoutDialogOpen(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await authApi.logout();
      queryClient.clear();
      clearAuth();
      setLogoutDialogOpen(false);
      navigate('/login', { replace: true });
    } catch {
      toast.error('Logout could not be confirmed. Please try again.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isExpanded = isDesktop ? !desktopCollapsed : true;
  const currentDrawerWidth = isDesktop && desktopCollapsed ? collapsedWidth : drawerWidth;

  
  const SidebarContent = (
    <Box sx={{ height: '100%', width:'100%', display: 'flex', position:'relative' ,flexDirection: 'column', background: 'linear-gradient(40deg, #1a2234 0%, #27354f 50%, #0c2340 100%)', color: '#94a3b8', overflowX: 'hidden' }}>
      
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
        position: 'absolute', top: -30, right: -50,
        width: 220, height: 220, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(14,165,233,.22) 0%, transparent 70%)',
      }} />
      
      <Box sx={{
        position: 'absolute', bottom: 0, left: -50,
        width: 260, height: 260, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(37,99,235,.18) 0%, transparent 70%)',
      }} />
      <Box sx={{ display: 'flex', justifyContent: isExpanded ? 'flex-start' : 'center', alignItems: 'center', gap: 1.5, p: 3, minHeight: 70 }}>
        <MicIcon sx={{ color: '#fff', fontSize: 28 }} />
        {isExpanded && (
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#ffffff', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
            Voice<Box component="span" sx={{ color: '#0ea5e9' }}>2</Box>Leader
          </Typography>
        )}
      </Box>

      
      <List sx={{ flex: 1, px: 1.5, py: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {navItems.map(({ key, icon: Icon, path }) => {
          const isActive = location.pathname.startsWith(path);
          return (
            <ListItem disablePadding key={key}>
              <ListItemButton
                component={RouterLink}
                to={path}
                onClick={() => !isDesktop && setMobileOpen(false)}
                sx={{
                  minHeight: 44,
                  justifyContent: isExpanded ? 'initial' : 'center',
                  px: 2.5,
                  borderRadius: 2,
                  bgcolor: isActive ? '#2563eb' : 'transparent',
                  color: isActive ? '#ffffff' : '#cbd5e1',
                  '&:hover': { bgcolor: isActive ? '#1d4ed8' : '#789CFF36', color: isActive ? '#ffffff' : '#ffffff',},
                }}
              >
                <ListItemIcon sx={{ minWidth: 0, mr: isExpanded ? 2 : 'auto', justifyContent: 'center', color: 'inherit' }}>
                  {key === 'notifications' ? (
                    <Badge badgeContent={unreadData?.unread_count ?? 0} color="error">
                      <Icon fontSize="small" />
                    </Badge>
                  ) : <Icon fontSize="small" />}
                </ListItemIcon>
                <ListItemText 
                  primary={t(`nav.${key}`, { defaultValue: key === 'games' ? 'Games' : key === 'game_admin' ? 'Game Admin' : key })} 
                  sx={{ 
                    opacity: isExpanded ? 1 : 0, 
                    m: 0, 
                    display: isExpanded ? 'block' : 'none',
                    '& .MuiTypography-root': { fontWeight: isActive ? 600 : 500, fontSize: isEnglish ? '0.9rem' : '0.75rem' } 
                  }} 
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      
      <List sx={{ px: 1.5, py: 3, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <ListItem disablePadding>
          <ListItemButton sx={{ minHeight: 44, justifyContent: isExpanded ? 'initial' : 'center', px: 2.5, borderRadius: 2, color: '#cbd5e1', '&:hover': { bgcolor: '#27354f', color: '#ffffff' } }}>
            <ListItemIcon sx={{ minWidth: 0, mr: isExpanded ? 2 : 'auto', justifyContent: 'center', color: 'inherit' }}><HelpIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="Help" sx={{ opacity: isExpanded ? 1 : 0, m: 0, display: isExpanded ? 'block' : 'none', '& .MuiTypography-root': { fontWeight: 500, fontSize: isEnglish ? '0.9rem' : '0.75rem' } }} />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton onClick={handleLogoutRequest} sx={{ minHeight: 44, justifyContent: isExpanded ? 'initial' : 'center', px: 2.5, borderRadius: 2, color: '#cbd5e1', '&:hover': { bgcolor: '#27354f', color: '#ffffff' } }}>
            <ListItemIcon sx={{ minWidth: 0, mr: isExpanded ? 2 : 'auto', justifyContent: 'center', color: 'inherit' }}><ExitToAppIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary={t('nav.logout')} sx={{ opacity: isExpanded ? 1 : 0, m: 0, display: isExpanded ? 'block' : 'none', '& .MuiTypography-root': { fontWeight: 500, fontSize: isEnglish ? '0.9rem' : '0.75rem' } }} />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', height: '100dvh', overflow: 'hidden', bgcolor: '#f4f7fe' }}>
      
      
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, border: 'none' },
        }}
      >
        {SidebarContent}
      </Drawer>

      
      <Box
        component="nav"
        sx={{
          display: { xs: 'none', lg: 'block' },
          width: currentDrawerWidth,
          flexShrink: 0,
          border: 'none',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.standard,
          }),
        }}
      >
        {SidebarContent}
      </Box>

      
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        
        <AppBar
          position="static"
          elevation={0}
          sx={{
            color: '#ffffff',
            background: 'linear-gradient(90deg, #102C4B 0%, #2563eb 100%)',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 10px 30px rgba(15,23,42,0.18)',
            backdropFilter: 'blur(16px)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: -60,
              right: { xs: -70, sm: 40 },
              width: 180,
              height: 180,
              borderRadius: '50%',
              bgcolor: 'rgba(255,255,255,0.08)',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              bottom: -80,
              right: { xs: 100, md: 420 },
              width: 160,
              height: 160,
              borderRadius: '50%',
              bgcolor: 'rgba(56,189,248,0.16)',
              pointerEvents: 'none',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              top: 18,
              left: { xs: 68, lg: 92 },
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: '8px solid rgba(255,255,255,0.06)',
              pointerEvents: 'none',
            }}
          />

          <Toolbar
            sx={{
              position: 'relative',
              zIndex: 1,
              minHeight: { xs: '68px !important', sm: '74px !important' },
              px: { xs: 1.5, sm: 3, md: 4 },
              display: 'flex',
              justifyContent: 'space-between',
              gap: { xs: 1.25, md: 2.5 },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, minWidth: 0 }}>
              <IconButton
                aria-label="open drawer"
                onClick={handleDrawerToggle}
                edge="start"
                sx={{
                  width: { xs: 40, sm: 44 },
                  height: { xs: 40, sm: 44 },
                  mr: { xs: 0.25, sm: 0.5 },
                  color: '#ffffff',
                }}
              >
                {!isDesktop || desktopCollapsed ? <MenuIcon /> : <MenuOpenIcon />}
              </IconButton>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: { xs: '0.92rem', sm: '1.05rem' },
                    lineHeight: 1.25,
                    mt: 0.45,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: { xs: 170, sm: 360, md: 460 },
                  }}
                >
                  Welcome back, {user?.full_name?.split(' ')[0]}
                </Typography>
                <Typography
                  sx={{
                    display: { xs: 'none', sm: 'block' },
                    color: 'rgba(255,255,255,0.78)',
                    fontSize: '0.76rem',
                    fontWeight: 500,
                    mt: 0.25,
                  }}
                >
                  Manage tickets, referrals and work updates from one place
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1, md: 1.5 } }}>
              <Paper
                component="div"
                sx={{
                  p: '4px',
                  display: { xs: 'none', md: 'flex' },
                  alignItems: 'center',
                  width: { md: 280, xl: 340 },
                  height: 42,
                  borderRadius: 999,
                  bgcolor: 'rgba(255,255,255,0.88)',
                  border: '1px solid #dbeafe',
                  boxShadow: '0 8px 22px rgba(15,23,42,0.05)',
                }}
              >
                <SearchIcon sx={{ ml: 1.2, mr: 0.5, fontSize: 18, color: '#94a3b8' }} />
                <InputBase
                  sx={{ flex: 1, fontSize: '0.82rem', color: '#334155', fontWeight: 500 }}
                  placeholder="Search here"
                />
                <IconButton
                  type="button"
                  sx={{
                    p: '6px',
                    bgcolor: '#2563eb',
                    color: '#ffffff',
                    borderRadius: '50%',
                    '&:hover': { bgcolor: '#1d4ed8' },
                  }}
                  aria-label="search"
                >
                  <SearchIcon fontSize="small" />
                </IconButton>
              </Paper>

              <IconButton
                  onClick={() => navigate('/app/notifications')}
                  aria-label="notifications"
                  sx={{
                    width: { xs: 38, sm: 42 },
                    height: { xs: 38, sm: 42 },
                    color: '#2563eb',
                    bgcolor: '#ffffff',
                    border: '1px solid #dbeafe',
                    borderRadius: 2.25,
                    boxShadow: '0 6px 18px rgba(37,99,235,0.08)',
                    '&:hover': { bgcolor: '#eff6ff', borderColor: '#93c5fd' },
                  }}
                >
                  <Badge badgeContent={unreadData?.unread_count ?? 0} color="error">
                    <NotificationsIcon fontSize="small" />
                  </Badge>
              </IconButton>

              <Box>
                {/* Compact language switcher for phones */}
                <IconButton
                  onClick={handleLangClick}
                  aria-label={`Change language. Current language: ${currentLanguage.label}`}
                  sx={{
                    display: { xs: 'flex', sm: 'none' },
                    width: 40,
                    height: 40,
                    color: '#2563eb',
                    bgcolor: '#ffffff',
                    border: '1px solid #dbeafe',
                    borderRadius: 2.25,
                    boxShadow: '0 6px 18px rgba(37,99,235,0.08)',
                    '&:hover': {
                      bgcolor: '#eff6ff',
                      borderColor: '#93c5fd',
                    },
                  }}
                >
                  <LanguageIcon fontSize="small" />
                </IconButton>

                {/* Full language switcher for tablet and desktop */}
                <Button
                  onClick={handleLangClick}
                  startIcon={<LanguageIcon fontSize="small" />}
                  sx={{
                    minHeight: 42,
                    px: 1.6,
                    color: '#334155',
                    bgcolor: '#ffffff',
                    border: '1px solid #dbeafe',
                    borderRadius: 2.25,
                    textTransform: 'none',
                    display: { xs: 'none', sm: 'flex' },
                    fontWeight: 800,
                    fontSize: '0.72rem',
                    boxShadow: '0 6px 18px rgba(37,99,235,0.08)',
                    '&:hover': {
                      bgcolor: '#eff6ff',
                      borderColor: '#93c5fd',
                    },
                  }}
                >
                  {currentLanguage.label}
                </Button>

                <Menu
                  anchorEl={anchorElLang}
                  open={openLangMenu}
                  onClose={handleLangClose}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 1.25,
                        borderRadius: 3,
                        minWidth: 170,
                        maxWidth: 'calc(100vw - 24px)',
                        boxShadow: '0 18px 45px rgba(15,23,42,0.16)',
                        bgcolor: '#ffffff',
                        border: '1px solid #dbeafe',
                        p: 0.6,
                      }
                    }
                  }}
                >
                  {LANGUAGES.map((lang) => {
                    const selected = currentLanguage.code === lang.code;

                    return (
                      <MenuItem
                        key={lang.code}
                        selected={selected}
                        onClick={() => changeLanguage(lang.code)}
                        sx={{
                          minHeight: 42,
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: selected ? '#1d4ed8' : '#1e293b',
                          py: 1.15,
                          px: 1.6,
                          borderRadius: 2,
                          transition: 'all 0.2s ease',
                          bgcolor: selected ? '#eff6ff' : 'transparent',
                          '&.Mui-selected': { bgcolor: '#eff6ff' },
                          '&.Mui-selected:hover': { bgcolor: '#dbeafe' },
                          '&:hover': { bgcolor: '#eff6ff', color: '#1d4ed8' },
                        }}
                      >
                        <Box
                          component="span"
                          sx={{
                            minWidth: 30,
                            mr: 1.25,
                            color: selected ? '#2563eb' : '#94a3b8',
                            fontSize: '0.66rem',
                            fontWeight: 900,
                            letterSpacing: 0.7,
                          }}
                        >
                          {lang.code.toUpperCase()}
                        </Box>
                        {lang.label}
                      </MenuItem>
                    );
                  })}
                </Menu>
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: { xs: 0.8, sm: 1.15 },
                  pl: { xs: 0, sm: 1 },
                  ml: { xs: 0, sm: 0.25 },
                  borderLeft: { xs: 'none', sm: '1px solid rgba(255,255,255,0.18)' },
                }}
              >
                <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' }, maxWidth: 170 }}>
                  <Typography
                    sx={{
                      fontWeight: 800,
                      color: '#ffffff',
                      lineHeight: 1.2,
                      fontSize: '0.82rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user?.full_name}
                  </Typography>
                  <Typography
                    sx={{
                      color: 'rgba(255,255,255,0.72)',
                      textTransform: 'capitalize',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                    }}
                  >
                    {user?.role} Member
                  </Typography>
                </Box>
                <IconButton
                  onClick={() => navigate('/app/profile')}
                  aria-label="Go to profile"
                  title="Go to profile"
                  sx={{ p: 0, borderRadius: '50%' }}
                >
                  <Avatar
                    src={user?.profile_photo || undefined}
                    sx={{
                      width: { xs: 38, sm: 44 },
                      height: { xs: 38, sm: 44 },
                      bgcolor: '#2563eb',
                      color: '#ffffff',
                      border: '3px solid #ffffff',
                      boxShadow: '0 8px 22px rgba(15,23,42,0.25)',
                      fontWeight: 800,
                    }}
                  >
                    {user?.full_name?.[0].toUpperCase()}
                  </Avatar>
                </IconButton>
              </Box>
            </Box>
          </Toolbar>
        </AppBar>
        
        <Box
          component="main"
          sx={{
            flex: 1,
            overflowY: 'auto',
            p: { xs: 2, sm: 3, md: 4 },
            minHeight: 0,
            bgcolor: '#eef4ff',
            background: 'linear-gradient(180deg, #f5f8ff 0%, #eef4ff 100%)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ maxWidth: 1400, margin: '0 auto', width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <Outlet />
          </Box>
        </Box>
      </Box>

      <Dialog
        open={logoutDialogOpen}
        onClose={handleLogoutDialogClose}
        fullWidth
        maxWidth="xs"
        aria-labelledby="logout-confirmation-title"
          slotProps={{
            paper: {
              sx: {
                width: { xs: 'calc(100% - 32px)', sm: 420 },
                m: 2,
                borderRadius: 5,
                overflow: 'hidden',
                border: '1px solid #dbeafe',
                boxShadow: '0 28px 80px rgba(15,23,42,0.28)',
              },
            },

            backdrop: {
              sx: {
                bgcolor: 'rgba(15,23,42,0.58)',
                backdropFilter: 'blur(5px)',
              },
            },
          }}
      >
        <Box
          sx={{
            position: 'relative',
            px: { xs: 2.5, sm: 3.5 },
            pt: { xs: 3, sm: 3.5 },
            pb: 2.25,
            textAlign: 'center',
            background: 'linear-gradient(145deg, #eff6ff 0%, #ffffff 70%)',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: -55,
              right: -50,
              width: 150,
              height: 150,
              borderRadius: '50%',
              bgcolor: 'rgba(37,99,235,0.08)',
            }}
          />

          <Box
            sx={{
              position: 'relative',
              width: 68,
              height: 68,
              mx: 'auto',
              mb: 2,
              display: 'grid',
              placeItems: 'center',
              borderRadius: '22px',
              color: '#ffffff',
              background: 'linear-gradient(135deg, #2563eb 0%, #102C4B 100%)',
              boxShadow: '0 14px 30px rgba(37,99,235,0.28)',
              transform: 'rotate(-4deg)',
            }}
          >
            <ExitToAppIcon sx={{ fontSize: 32, transform: 'rotate(4deg)' }} />
          </Box>

          <Typography
            id="logout-confirmation-title"
            sx={{
              position: 'relative',
              color: '#0f172a',
              fontWeight: 900,
              fontSize: { xs: '1.25rem', sm: '1.4rem' },
              letterSpacing: '-0.02em',
            }}
          >
            {t('logout.confirmTitle', { defaultValue: 'Confirm logout' })}
          </Typography>
        </Box>

        <DialogContent sx={{ px: { xs: 2.5, sm: 3.5 }, pt: 1.5, pb: 2.5, textAlign: 'center' }}>
          <Typography sx={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.7 }}>
            {t('logout.confirmMessage', {
              defaultValue: 'Are you sure you want to log out of your account?',
            })}
          </Typography>
          <Typography
            sx={{
              mt: 1,
              color: '#94a3b8',
              fontSize: '0.76rem',
              fontWeight: 600,
            }}
          >
            {t('logout.loginAgainMessage', {
              defaultValue: 'You will need to sign in again to continue.',
            })}
          </Typography>
        </DialogContent>

        <DialogActions
          sx={{
            px: { xs: 2.5, sm: 3.5 },
            pb: { xs: 2.5, sm: 3.5 },
            pt: 0,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 1.25,
          }}
        >
          <Button
            onClick={handleLogoutDialogClose}
            disabled={isLoggingOut}
            fullWidth
            sx={{
              minHeight: 46,
              m: '0 !important',
              borderRadius: 2.5,
              border: '1px solid #cbd5e1',
              color: '#334155',
              bgcolor: '#ffffff',
              textTransform: 'none',
              fontWeight: 800,
              '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' },
            }}
          >
            {t('common.cancel', { defaultValue: 'Cancel' })}
          </Button>

          <Button
            onClick={handleLogout}
            disabled={isLoggingOut}
            fullWidth
            variant="contained"
            startIcon={
              isLoggingOut
                ? <CircularProgress size={17} color="inherit" />
                : <ExitToAppIcon fontSize="small" />
            }
            sx={{
              minHeight: 46,
              m: '0 !important',
              borderRadius: 2.5,
              bgcolor: '#2563eb',
              boxShadow: '0 10px 24px rgba(37,99,235,0.28)',
              textTransform: 'none',
              fontWeight: 800,
              '&:hover': { bgcolor: '#1d4ed8' },
              '&.Mui-disabled': { bgcolor: '#93c5fd', color: '#ffffff' },
            }}
          >
            {isLoggingOut
              ? t('logout.loggingOut', { defaultValue: 'Logging out...' })
              : t('logout.confirmButton', { defaultValue: 'Logout' })}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};