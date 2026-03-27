import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'

// ─── Types ──────────────────────────────────────────────────────────

export interface Shift {
  id: string
  outletId: string
  name: string
  dayOfWeek: number
  startTime: string
  endTime: string
  maxCovers: number | null
  maxBookingsPerSlot: number | null
  allowOnlineBooking: boolean
  walkInPercentage: number
  isActive: boolean
  sortOrder: number
}

export interface ShiftFormData {
  outletId: string
  name: string
  dayOfWeek: number
  startTime: string
  endTime: string
  maxCovers?: number | null
  maxBookingsPerSlot?: number | null
  allowOnlineBooking?: boolean
  walkInPercentage?: number
  isActive?: boolean
  sortOrder?: number
}

// ─── Queries ────────────────────────────────────────────────────────

export function useShifts(outletId: string | null) {
  return useQuery<Shift[]>({
    queryKey: ['shifts', outletId],
    queryFn: async () => {
      const { data } = await api.get(`/shifts?outletId=${outletId}`)
      return data
    },
    enabled: !!outletId,
  })
}

// ─── Mutations ──────────────────────────────────────────────────────

export function useCreateShift() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: ShiftFormData) => {
      const { data } = await api.post('/shifts', payload)
      return data
    },
    onSuccess: (_, vars) => {
      toast('success', 'Shift created')
      qc.invalidateQueries({ queryKey: ['shifts', vars.outletId] })
    },
    onError: (err) => toast('error', extractError(err, 'Failed to create shift')),
  })
}

export function useUpdateShift() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...payload }: ShiftFormData & { id: string }) => {
      const { data } = await api.put(`/shifts/${id}`, payload)
      return data
    },
    onSuccess: (_, vars) => {
      toast('success', 'Shift updated')
      qc.invalidateQueries({ queryKey: ['shifts', vars.outletId] })
    },
    onError: (err) => toast('error', extractError(err, 'Failed to update shift')),
  })
}

export function useDeleteShift() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, outletId }: { id: string; outletId: string }) => {
      await api.delete(`/shifts/${id}`)
      return outletId
    },
    onSuccess: (outletId) => {
      toast('success', 'Shift deleted')
      qc.invalidateQueries({ queryKey: ['shifts', outletId] })
    },
    onError: (err) => toast('error', extractError(err, 'Failed to delete shift')),
  })
}
