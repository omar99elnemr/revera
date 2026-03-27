import { create } from 'zustand'

export interface Toast {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
}

const MAX_VISIBLE_TOASTS = 3

interface ToastState {
  toasts: Toast[]
  addToast: (type: Toast['type'], message: string) => void
  removeToast: (id: string) => void
}

let counter = 0

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (type, message) => {
    const id = `toast-${++counter}`
    set((state) => {
      const next = [...state.toasts, { id, type, message }]
      // Cap visible toasts — remove oldest
      return { toasts: next.slice(-MAX_VISIBLE_TOASTS) }
    })
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
    }, 4000)
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))

export function toast(type: Toast['type'], message: string) {
  useToastStore.getState().addToast(type, message)
}
