import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import './i18n'
import './pages/games/cricketTheme.css'
import { useAuthStore } from './store/authStore'
import { UserLayout } from './components/layout/UserLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { LandingPage } from './pages/landing/LandingPage'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { TicketsPage } from './pages/tickets/TicketsPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { ReferralsPage } from './pages/referrals/ReferralsPage'
import { NotificationsPage } from './pages/notifications/NotificationsPage'
import { WorkPage } from './pages/work/WorkPage'
import { OrgApprovalsPage } from './pages/work/OrgApprovalsPage'
import { GamesPage, GameDetailPage, CreateGamePage, CreateTeamPage, TeamListPage, TeamDetailPage, TeamHistoryPage, ChallengeTeamPage, AdminGamesPage, LiveScorePage } from './pages/games'
import { EsevaiServicesPage } from './pages/esevai/EsevaiServicesPage'
import { EsevaiServiceDetailPage } from './pages/esevai/EsevaiServiceDetailPage'
import { EsevaiApplicationGuidePage } from './pages/esevai/EsevaiApplicationGuidePage'
import { EsevaiApplicationFormPage } from './pages/esevai/EsevaiApplicationFormPage'
import { MyEsevaiApplicationsPage } from './pages/esevai/MyEsevaiApplicationsPage'
import { EsevaiApplicationDetailPage } from './pages/esevai/EsevaiApplicationDetailPage'
import { ErrorBoundary } from './components/ErrorBoundary'

import { createTheme, ThemeProvider, CssBaseline } from '@mui/material'

const theme = createTheme({
  typography: {
    fontFamily: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  palette: {
    primary: {
      main: '#0ea5e9',
    },
  },
})

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } })

// Old /app/events/:id deep links (e.g. from notifications sent before the
// rename) still land here — bounce them to the same event under /games.
const RedirectEventId = () => {
  const { id } = useParams()
  return <Navigate to={`/app/games/${id}`} replace />
}

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore(
    state => state.isAuthenticated
  );

  return isAuthenticated
    ? <>{children}</>
    : <Navigate to="/login" replace />;
};


const PublicOnlyRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore(
    state => state.isAuthenticated
  );

  return isAuthenticated
    ? <Navigate to="/app/dashboard" replace />
    : <>{children}</>;
};

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <ErrorBoundary>
        <BrowserRouter>
          <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
          <Routes>
            {/* Public routes */}
            <Route path="/"         element={<LandingPage />} />
            <Route path="/login" element={ <PublicOnlyRoute> <LoginPage /> </PublicOnlyRoute>}/>
            <Route path="/register" element={ <PublicOnlyRoute> <RegisterPage /> </PublicOnlyRoute> }/>
            {/* Protected app routes */}
            <Route path="/app" element={<ProtectedRoute><UserLayout /></ProtectedRoute>}>
              <Route index                  element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard"       element={<DashboardPage />} />
              <Route path="tickets"         element={<TicketsPage />} />
              <Route path="esevai/services"                element={<EsevaiServicesPage />} />
              <Route path="esevai/services/:id/guide"  element={<EsevaiApplicationGuidePage />} />
              <Route path="esevai/services/:id"             element={<EsevaiServiceDetailPage />} />
              <Route path="esevai/applications"             element={<MyEsevaiApplicationsPage />} />
              <Route path="esevai/applications/:id/form"    element={<EsevaiApplicationFormPage />} />
              <Route path="esevai/applications/:id"         element={<EsevaiApplicationDetailPage />} />
              <Route path="profile"         element={<ProfilePage />} />
              <Route path="referrals"       element={<ReferralsPage />} />
              <Route path="notifications"   element={<NotificationsPage />} />
              {/* ── NEW ── */}
              <Route path="work"            element={<WorkPage />} />
              <Route path="org-approvals"   element={<OrgApprovalsPage />} />
              <Route path="games" element={<GamesPage />} />
              <Route path="games/create" element={<CreateGamePage />} />
              <Route path="games/teams" element={<TeamListPage />} />
              <Route path="games/teams/:teamId" element={<TeamDetailPage />} />
              <Route path="games/teams/:teamId/history" element={<TeamHistoryPage />} />
              <Route path="games/teams/:teamId/challenge" element={<ChallengeTeamPage />} />
              <Route path="games/admin" element={<AdminGamesPage />} />
              <Route path="games/matches/:id/live-score" element={<LiveScorePage />} />
              <Route path="games/:id" element={<GameDetailPage />} />
              <Route path="games/:id/create-team" element={<CreateTeamPage />} />
              {/* Legacy /events links keep working, redirected to /games */}
              <Route path="events" element={<Navigate to="/app/games" replace />} />
              <Route path="events/teams" element={<Navigate to="/app/games/teams" replace />} />
              <Route path="events/admin" element={<Navigate to="/app/games/admin" replace />} />
              <Route path="events/:id" element={<RedirectEventId />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  )
}