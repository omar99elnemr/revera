import { useEffect, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore.ts'

export interface Shortcut {
  key: string
  label: string
  description: string
  action: () => void
  roles?: string[]
}

export function useKeyboardShortcuts() {
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const [showPalette, setShowPalette] = useState(false)

  const shortcuts: Shortcut[] = [
    { key: 'n', label: 'N', description: 'New Reservation', action: () => navigate('/reservations'), roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
    { key: 'w', label: 'W', description: 'Waitlist', action: () => navigate('/waitlist'), roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
    { key: 'g', label: 'G', description: 'Guest Search', action: () => navigate('/guests'), roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
    { key: 'f', label: 'F', description: 'Floor Plan', action: () => navigate('/floor-plan'), roles: ['Admin', 'FBManager', 'OutletManager', 'Hostess'] },
    { key: 'd', label: 'D', description: 'Dashboard', action: () => navigate('/dashboard') },
    { key: 'r', label: 'R', description: 'Reports', action: () => navigate('/reports'), roles: ['Admin', 'FBManager', 'OutletManager'] },
    { key: 's', label: 'S', description: 'Settings', action: () => navigate('/settings'), roles: ['Admin', 'FBManager', 'OutletManager'] },
    { key: '/', label: '/', description: 'Command Palette', action: () => setShowPalette(prev => !prev) },
  ]

  const filteredShortcuts = shortcuts.filter(s => {
    if (!s.roles) return true
    if (!user) return false
    return s.roles.includes(user.role)
  })

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Don't trigger if user is typing in an input/textarea/select/contenteditable
    const target = e.target as HTMLElement
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable
    ) return

    // Don't trigger with modifier keys (except for /)
    if (e.ctrlKey || e.metaKey || e.altKey) return

    const shortcut = filteredShortcuts.find(s => s.key === e.key.toLowerCase())
    if (shortcut) {
      e.preventDefault()
      shortcut.action()
    }
  }, [filteredShortcuts])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  return { shortcuts: filteredShortcuts, showPalette, setShowPalette }
}
