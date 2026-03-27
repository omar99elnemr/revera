import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '@/components/ProtectedRoute.tsx'
import { DashboardLayout } from '@/layouts/DashboardLayout.tsx'
import { Loader2 } from 'lucide-react'

// ── Lazy-loaded pages for code splitting ──────────────────────────
const LoginPage = lazy(() => import('@/pages/LoginPage.tsx').then(m => ({ default: m.LoginPage })))
const DashboardPage = lazy(() => import('@/pages/DashboardPage.tsx').then(m => ({ default: m.DashboardPage })))
const ReservationsPage = lazy(() => import('@/pages/ReservationsPage.tsx').then(m => ({ default: m.ReservationsPage })))
const GuestsPage = lazy(() => import('@/pages/GuestsPage.tsx').then(m => ({ default: m.GuestsPage })))
const FloorPlanPage = lazy(() => import('@/pages/FloorPlanPageV2.tsx').then(m => ({ default: m.FloorPlanPage })))
const WaitlistPage = lazy(() => import('@/pages/WaitlistPage.tsx').then(m => ({ default: m.WaitlistPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage.tsx').then(m => ({ default: m.SettingsPage })))
const ReportsPage = lazy(() => import('@/pages/ReportsPage.tsx').then(m => ({ default: m.ReportsPage })))
const GateCheckerPage = lazy(() => import('@/pages/GateCheckerPage.tsx').then(m => ({ default: m.GateCheckerPage })))
const ProfilePage = lazy(() => import('@/pages/ProfilePage.tsx').then(m => ({ default: m.ProfilePage })))
const CustomerDetailPage = lazy(() => import('@/pages/CustomerDetailPage.tsx').then(m => ({ default: m.CustomerDetailPage })))
const RequestsPage = lazy(() => import('@/pages/RequestsPage.tsx').then(m => ({ default: m.RequestsPage })))
const PublicOutletsPage = lazy(() => import('@/pages/PublicBookingPage.tsx').then(m => ({ default: m.PublicOutletsPage })))
const PublicBookingWizardPage = lazy(() => import('@/pages/PublicBookingPage.tsx').then(m => ({ default: m.PublicBookingWizardPage })))
const UnauthorizedPage = lazy(() => import('@/pages/UnauthorizedPage.tsx').then(m => ({ default: m.UnauthorizedPage })))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage.tsx').then(m => ({ default: m.NotFoundPage })))

// ── Loading Fallback ──────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <Loader2 size={24} className="animate-spin text-orange-500" />
    </div>
  )
}

function SuspensePage({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>
}

// ── Router ────────────────────────────────────────────────────────
export const router = createBrowserRouter([
  {
    path: '/login',
    element: <SuspensePage><LoginPage /></SuspensePage>,
  },
  {
    path: '/unauthorized',
    element: <SuspensePage><UnauthorizedPage /></SuspensePage>,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: '/dashboard', element: <SuspensePage><DashboardPage /></SuspensePage> },
          { path: '/reservations', element: <SuspensePage><ReservationsPage /></SuspensePage> },
          { path: '/guests', element: <SuspensePage><GuestsPage /></SuspensePage> },
          { path: '/guests/:id', element: <SuspensePage><CustomerDetailPage /></SuspensePage> },
          { path: '/requests', element: <SuspensePage><RequestsPage /></SuspensePage> },
          { path: '/floor-plan', element: <SuspensePage><FloorPlanPage /></SuspensePage> },
          { path: '/waitlist', element: <SuspensePage><WaitlistPage /></SuspensePage> },
          { path: '/gate-checker', element: <SuspensePage><GateCheckerPage /></SuspensePage> },
          { path: '/profile', element: <SuspensePage><ProfilePage /></SuspensePage> },
          {
            path: '/reports',
            element: <ProtectedRoute allowedRoles={['Admin', 'FBManager', 'OutletManager']} />,
            children: [
              { index: true, element: <SuspensePage><ReportsPage /></SuspensePage> },
            ],
          },
          {
            path: '/settings',
            element: <ProtectedRoute allowedRoles={['Admin', 'FBManager', 'OutletManager']} />,
            children: [
              { index: true, element: <SuspensePage><SettingsPage /></SuspensePage> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '/book',
    element: <SuspensePage><PublicOutletsPage /></SuspensePage>,
  },
  {
    path: '/book/:slug',
    element: <SuspensePage><PublicBookingWizardPage /></SuspensePage>,
  },
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: '*',
    element: <SuspensePage><NotFoundPage /></SuspensePage>,
  },
])
