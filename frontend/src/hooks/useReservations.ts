import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import type { Reservation, ReservationDetail, PaginatedResponse } from '@/types/models.ts'

interface ReservationFilters {
  outletId: string
  date?: string
  status?: string
  source?: string
  search?: string
  tagId?: string
  page?: number
  pageSize?: number
}

export function useReservations(filters: ReservationFilters) {
  return useQuery<PaginatedResponse<Reservation>>({
    queryKey: ['reservations', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.set('outletId', filters.outletId)
      if (filters.date) params.set('date', filters.date)
      if (filters.status) params.set('status', filters.status)
      if (filters.source) params.set('source', filters.source)
      if (filters.search) params.set('search', filters.search)
      if (filters.tagId) params.set('tagId', filters.tagId)
      params.set('page', String(filters.page ?? 1))
      params.set('pageSize', String(filters.pageSize ?? 25))
      const { data } = await api.get(`/reservations?${params}`)
      return data
    },
    enabled: !!filters.outletId,
    placeholderData: keepPreviousData,
  })
}

interface CreateReservationData {
  guestId?: string
  guestName?: string
  guestPhone?: string
  guestEmail?: string
  guestTagIds?: string[]
  outletId: string
  partySize: number
  reservationStart: string
  source?: string
  type?: string
  specialRequests?: string
  internalNotes?: string
  tableIds?: string[]
  tagIds?: string[]
}

export function useCreateReservation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateReservationData) => {
      const res = await api.post('/reservations', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['guests'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', 'Reservation created successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to create reservation'))
    },
  })
}

export function useReservationDetail(id: string | null) {
  return useQuery<ReservationDetail>({
    queryKey: ['reservations', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get(`/reservations/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useUpdateReservation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { partySize?: number; reservationStart?: string; source?: string; specialRequests?: string; internalNotes?: string; tagIds?: string[] } }) => {
      const res = await api.put(`/reservations/${id}`, data)
      return res.data
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['reservations', 'detail', vars.id] })
      toast('success', 'Reservation updated')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update reservation'))
    },
  })
}

export function useAssignTable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, tableIds }: { id: string; tableIds: string[] }) => {
      const res = await api.post(`/reservations/${id}/assign-table`, { tableIds })
      return res.data
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['reservations', 'detail', vars.id] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', 'Tables assigned')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to assign tables'))
    },
  })
}

export function useUpdateReservationStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, reason, amountSpent, attendedMale, attendedFemale, attendedChildren }: { id: string; status: string; reason?: string; amountSpent?: number; attendedMale?: number; attendedFemale?: number; attendedChildren?: number }) => {
      const res = await api.patch(`/reservations/${id}/status`, { status, reason, amountSpent, attendedMale, attendedFemale, attendedChildren })
      return res.data
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', `Reservation marked as ${variables.status}`)
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update status'))
    },
  })
}
