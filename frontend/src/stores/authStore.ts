import { create } from 'zustand'
import type { UserInfo } from '@/types/auth.ts'
import { authApi } from '@/lib/api.ts'

interface AuthState {
  user: UserInfo | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: UserInfo | null) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (username: string, password: string) => {
    const { data } = await authApi.login({ username, password })
    localStorage.setItem('accessToken', data.accessToken)
    set({ user: data.user, isAuthenticated: true, isLoading: false })
  },

  logout: async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore logout errors
    }
    localStorage.removeItem('accessToken')
    set({ user: null, isAuthenticated: false, isLoading: false })
  },

  refresh: async () => {
    try {
      const { data } = await authApi.refresh()
      localStorage.setItem('accessToken', data.accessToken)
      set({ user: data.user, isAuthenticated: true, isLoading: false })
    } catch {
      localStorage.removeItem('accessToken')
      set({ user: null, isAuthenticated: false, isLoading: false })
    }
  },

  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),
}))
