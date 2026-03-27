import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import type { Guest, GuestNote, BirthdayGuest, PaginatedResponse } from '@/types/models.ts'

interface GuestFilters {
  search?: string
  tagId?: string
  vipStatus?: string
  isBlocked?: boolean
  page?: number
  pageSize?: number
}

export function useGuests(filters: GuestFilters = {}) {
  return useQuery<PaginatedResponse<Guest>>({
    queryKey: ['guests', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.search) params.set('search', filters.search)
      if (filters.tagId) params.set('tagId', filters.tagId)
      if (filters.vipStatus) params.set('vipStatus', filters.vipStatus)
      if (filters.isBlocked !== undefined) params.set('isBlocked', String(filters.isBlocked))
      params.set('page', String(filters.page ?? 1))
      params.set('pageSize', String(filters.pageSize ?? 25))
      const { data } = await api.get(`/guests?${params}`)
      return data
    },
  })
}

export function useGuest(id: string | undefined) {
  return useQuery<Guest>({
    queryKey: ['guests', id],
    queryFn: async () => {
      const { data } = await api.get(`/guests/${id}`)
      return data
    },
    enabled: !!id,
  })
}

interface CreateGuestData {
  name: string
  phone?: string
  phoneCountryCode?: string
  email?: string
  vipStatus?: string
  seatingPreference?: string
  birthday?: string
  gender?: string
  nationality?: string
  instagram?: string
  facebookUrl?: string
  companyName?: string
  position?: string
  address?: string
  membershipCode?: string
  tags?: string[]
  dietaryRestrictions?: string[]
}

export function useCreateGuest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateGuestData) => {
      const res = await api.post('/guests', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['guests'] })
      toast('success', 'Guest added successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to add guest'))
    },
  })
}

interface UpdateGuestData {
  name: string
  phone?: string
  phoneCountryCode?: string
  email?: string
  vipStatus?: string
  seatingPreference?: string
  birthday?: string
  gender?: string
  nationality?: string
  instagram?: string
  facebookUrl?: string
  companyName?: string
  position?: string
  address?: string
  membershipCode?: string
  isBlocked?: boolean
  blockReason?: string
}

export function useGuestReservations(guestId: string | undefined) {
  return useQuery({
    queryKey: ['guests', guestId, 'reservations'],
    queryFn: async () => {
      const { data } = await api.get(`/guests/${guestId}/reservations`)
      return data as { data: Array<{ id: string; outletId: string; partySize: number; reservationStart: string; reservationEnd: string; status: string; source: string; specialRequests: string | null; confirmationCode: string }>; total: number }
    },
    enabled: !!guestId,
  })
}

export function useUpdateGuest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateGuestData }) => {
      const res = await api.put(`/guests/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['guests'] })
      toast('success', 'Guest updated successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update guest'))
    },
  })
}

export function useDeleteGuest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/guests/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['guests'] })
      qc.invalidateQueries({ queryKey: ['reservations'] })
      toast('success', 'Guest deleted successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to delete guest'))
    },
  })
}

// ── Notes ──

export function useGuestNotes(guestId: string | undefined) {
  return useQuery<GuestNote[]>({
    queryKey: ['guests', guestId, 'notes'],
    queryFn: async () => {
      const { data } = await api.get(`/guests/${guestId}/notes`)
      return data
    },
    enabled: !!guestId,
  })
}

export function useAddGuestNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ guestId, note, isInternal }: { guestId: string; note: string; isInternal?: boolean }) => {
      const res = await api.post(`/guests/${guestId}/notes`, { note, isInternal: isInternal ?? true })
      return res.data
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['guests', vars.guestId, 'notes'] })
      toast('success', 'Note added')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to add note'))
    },
  })
}

export function useDeleteGuestNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ guestId, noteId }: { guestId: string; noteId: string }) => {
      await api.delete(`/guests/${guestId}/notes/${noteId}`)
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['guests', vars.guestId, 'notes'] })
      toast('success', 'Note deleted')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to delete note'))
    },
  })
}

// ── Blacklist ──

export function useToggleBlacklist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, isBlocked, reason }: { id: string; isBlocked: boolean; reason?: string }) => {
      const res = await api.patch(`/guests/${id}/blacklist`, { isBlocked, reason })
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['guests'] })
      toast('success', 'Guest status updated')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update guest'))
    },
  })
}

// ── Birthdays ──

export function useBirthdays(month: number) {
  return useQuery<BirthdayGuest[]>({
    queryKey: ['guests', 'birthdays', month],
    queryFn: async () => {
      const { data } = await api.get(`/guests/birthdays?month=${month}`)
      return data
    },
    enabled: month >= 1 && month <= 12,
  })
}

// ── Reviews ──

export interface GuestReview {
  id: string
  reservationId: string | null
  rating: number
  comment: string | null
  reservationDate?: string | null
  createdBy: string
  createdAt: string
}

export function useGuestReviews(guestId: string | undefined) {
  return useQuery<GuestReview[]>({
    queryKey: ['guests', guestId, 'reviews'],
    queryFn: async () => {
      const { data } = await api.get(`/guests/${guestId}/reviews`)
      return data
    },
    enabled: !!guestId,
  })
}

export function useAddGuestReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ guestId, rating, comment, reservationId }: { guestId: string; rating: number; comment?: string; reservationId?: string }) => {
      const res = await api.post(`/guests/${guestId}/reviews`, { rating, comment, reservationId })
      return res.data
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['guests', vars.guestId, 'reviews'] })
      qc.invalidateQueries({ queryKey: ['guests', vars.guestId] })
      toast('success', 'Review added')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to add review'))
    },
  })
}

export function useDeleteGuestReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ guestId, reviewId }: { guestId: string; reviewId: string }) => {
      await api.delete(`/guests/${guestId}/reviews/${reviewId}`)
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['guests', vars.guestId, 'reviews'] })
      qc.invalidateQueries({ queryKey: ['guests', vars.guestId] })
      toast('success', 'Review deleted')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to delete review'))
    },
  })
}

// ── Activity Log ──

export interface GuestActivity {
  id: string
  type: string
  reservationId: string
  confirmationCode: string
  fromStatus: string
  toStatus: string
  notes: string | null
  changedBy: string
  timestamp: string
}

export function useGuestActivity(guestId: string | undefined, page = 1) {
  return useQuery<{ data: GuestActivity[]; total: number }>({
    queryKey: ['guests', guestId, 'activity', page],
    queryFn: async () => {
      const { data } = await api.get(`/guests/${guestId}/activity`, { params: { page, pageSize: 20 } })
      return data
    },
    enabled: !!guestId,
  })
}
