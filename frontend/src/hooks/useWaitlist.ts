import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import type { WaitlistEntry } from '@/types/models.ts'

export function useWaitlist(outletId: string | undefined) {
  return useQuery<WaitlistEntry[]>({
    queryKey: ['waitlist', outletId],
    queryFn: async () => {
      const { data } = await api.get(`/waitlist?outletId=${outletId}`)
      return data
    },
    enabled: !!outletId,
    refetchInterval: 30_000,
  })
}

interface CreateWaitlistData {
  outletId: string
  guestId?: string
  guestName?: string
  guestPhone?: string
  partySize: number
  notes?: string
}

export function useCreateWaitlistEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateWaitlistData) => {
      const res = await api.post('/waitlist', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] })
      toast('success', 'Added to waitlist')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to add to waitlist'))
    },
  })
}

export function useNotifyWaitlistEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/waitlist/${id}/notify`)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] })
      toast('success', 'Guest notified')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to notify guest'))
    },
  })
}

export function useSeatWaitlistEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/waitlist/${id}/seat`)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] })
      toast('success', 'Guest seated')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to seat guest'))
    },
  })
}

export function useCancelWaitlistEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/waitlist/${id}/cancel`)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] })
      toast('success', 'Removed from waitlist')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to remove from waitlist'))
    },
  })
}
