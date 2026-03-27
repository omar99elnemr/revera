import { useState, useEffect, useCallback, useMemo } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore.ts'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useOutlets } from '@/hooks/useOutlets.ts'
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  UtensilsCrossed,
  ClipboardList,
  Settings,
  BarChart3,
  LogOut,
  Menu,
  Building2,
  ScanLine,
  UserCircle,
  Inbox,
  Moon,
  Sun,
  Pin,
  PinOff,
  Command,
} from 'lucide-react'
import { cn } from '@/lib/utils.ts'
import { useThemeStore } from '@/stores/themeStore.ts'
import { useReservationHub } from '@/hooks/useSignalR.ts'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts.ts'
import { CommandPalette } from '@/components/CommandPalette.tsx'
import { ErrorBoundary } from '@/components/ErrorBoundary.tsx'
import { LanguageSwitcher } from '@/components/LanguageSwitcher.tsx'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/reservations', label: 'Reservations', icon: CalendarDays, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/requests', label: 'Requests', icon: Inbox, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/guests', label: 'Guests', icon: Users, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/floor-plan', label: 'Floor Plan', icon: UtensilsCrossed, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/waitlist', label: 'Waitlist', icon: ClipboardList, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/gate-checker', label: 'Gate Checker', icon: ScanLine, roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['Admin', 'FBManager', 'OutletManager'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['Admin', 'FBManager', 'OutletManager'] },
]

function ThemeIcon({ size }: { size: number }) {
  const theme = useThemeStore(s => s.theme)
  return theme === 'dark' ? <Sun size={size} /> : <Moon size={size} />
}
function ThemeLabel() {
  const theme = useThemeStore(s => s.theme)
  return <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
}

export function DashboardLayout() {
  const [pinned, setPinned] = useState(() => {
    const saved = localStorage.getItem('reserva-sidebar-pinned')
    return saved !== null ? saved === 'true' : true
  })
  const [hovered, setHovered] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const { selectedOutletId, setSelectedOutletId } = useOutletStore()
  const { data: outlets } = useOutlets()
  const navigate = useNavigate()
  const theme = useThemeStore(s => s.theme)
  useReservationHub()
  const { shortcuts, showPalette, setShowPalette } = useKeyboardShortcuts()

  // Filter outlets for scoped users
  const accessibleOutlets = useMemo(() => {
    if (!outlets || !user) return outlets ?? []
    // Admin and FBManager see all outlets
    if (user.role === 'Admin' || user.role === 'FBManager') return outlets
    // Scoped users only see their assigned outlets
    const userOutletIds = user.outletIds ?? []
    if (userOutletIds.length === 0) return outlets
    return outlets.filter(o => userOutletIds.includes(o.id))
  }, [outlets, user])

  // Sidebar is collapsed when unpinned and not hovered
  const collapsed = !pinned && !hovered

  const togglePin = useCallback(() => {
    setPinned(prev => {
      const next = !prev
      localStorage.setItem('reserva-sidebar-pinned', String(next))
      return next
    })
  }, [])

  // Initialize dark class on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (outlets && outlets.length > 0 && !selectedOutletId) {
      setSelectedOutletId(outlets[0].id)
    }
  }, [outlets, selectedOutletId, setSelectedOutletId])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const filteredNav = navItems.filter(
    (item) => !user || item.roles.includes(user.role),
  )

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar text-white transition-all duration-300 lg:static',
          collapsed ? 'w-16' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
        onMouseEnter={() => { if (!pinned) setHovered(true) }}
        onMouseLeave={() => { if (!pinned) setHovered(false) }}
      >
        {/* Logo */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
          {collapsed ? (
            <div className="mx-auto bg-orange-500 p-1.5 rounded-lg">
              <UtensilsCrossed size={16} />
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="bg-orange-500 p-1.5 rounded-lg shadow-sm shadow-orange-500/30">
                <UtensilsCrossed size={16} />
              </div>
              <span className="text-lg font-bold tracking-wider">RESERVA</span>
            </div>
          )}
          <button
            onClick={togglePin}
            className="hidden lg:flex items-center justify-center p-1.5 rounded-lg hover:bg-sidebar-hover transition-colors"
            title={pinned ? 'Unpin sidebar (auto-collapse)' : 'Pin sidebar (stay expanded)'}
          >
            {pinned ? <Pin size={16} className="text-orange-400" /> : <PinOff size={16} className="text-stone-500" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
          {filteredNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 mx-2 px-3 py-2.5 text-sm rounded-lg transition-all duration-200',
                  isActive
                    ? 'bg-orange-500/15 text-orange-400 font-medium border-l-[3px] border-orange-500'
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-200 border-l-[3px] border-transparent',
                  collapsed && 'justify-center px-2 mx-1',
                )
              }
            >
              <item.icon size={20} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User / Logout */}
        <div className="border-t border-white/10 p-4 space-y-2">
          {!collapsed && user && (
            <div className="mb-2 text-sm">
              <p className="font-medium text-stone-200">{user.name}</p>
              <p className="text-xs text-stone-500">{user.role}</p>
            </div>
          )}
          <button
            onClick={() => useThemeStore.getState().toggle()}
            className={cn(
              'flex items-center gap-2 text-sm text-stone-400 hover:text-orange-400 transition-colors',
              collapsed && 'justify-center w-full',
            )}
          >
            <ThemeIcon size={18} />
            {!collapsed && <ThemeLabel />}
          </button>
          <LanguageSwitcher collapsed={collapsed} />
          <NavLink
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2 text-sm transition-colors',
                isActive ? 'text-orange-400' : 'text-stone-400 hover:text-orange-400',
                collapsed && 'justify-center w-full',
              )
            }
          >
            <UserCircle size={18} />
            {!collapsed && <span>Profile</span>}
          </NavLink>
          <button
            onClick={handleLogout}
            className={cn(
              'flex items-center gap-2 text-sm text-stone-400 hover:text-orange-400 transition-colors',
              collapsed && 'justify-center w-full',
            )}
          >
            <LogOut size={18} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 items-center gap-4 border-b bg-white px-4 lg:px-6">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-1 rounded hover:bg-gray-100"
          >
            <Menu size={24} />
          </button>

          {/* Outlet selector — filtered by user access */}
          {accessibleOutlets && accessibleOutlets.length > 0 && (
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-orange-500" />
              <select
                value={selectedOutletId ?? ''}
                onChange={(e) => setSelectedOutletId(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              >
                {accessibleOutlets.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex-1" />

          {/* Keyboard shortcut hint */}
          <button
            onClick={() => setShowPalette(true)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-400 hover:border-orange-300 hover:text-orange-500 transition"
          >
            <Command size={12} />
            <span>Press</span>
            <kbd className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 font-mono text-[10px] text-gray-500">/</kbd>
          </button>

          {user && (
            <div className="text-sm text-gray-600">
              {user.name}
            </div>
          )}
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>

        {/* Command Palette */}
        <CommandPalette open={showPalette} onClose={() => setShowPalette(false)} shortcuts={shortcuts} />
      </div>
    </div>
  )
}
