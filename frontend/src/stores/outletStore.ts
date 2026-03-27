import { create } from 'zustand'

interface OutletState {
  selectedOutletId: string | null
  setSelectedOutletId: (id: string) => void
  /** Check if the current user has access to a given outlet */
  hasAccess: (outletId: string, userOutletIds: string[]) => boolean
}

export const useOutletStore = create<OutletState>((set) => ({
  selectedOutletId: null,
  setSelectedOutletId: (id: string) => set({ selectedOutletId: id }),
  hasAccess: (_outletId: string, userOutletIds: string[]) => {
    // If user has no scoped outlets (Admin/FBManager), they have access to all
    if (userOutletIds.length === 0) return true
    return userOutletIds.includes(_outletId)
  },
}))
