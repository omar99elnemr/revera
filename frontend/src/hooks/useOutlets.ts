import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import type { Outlet } from '@/types/models.ts'

export function useOutlets() {
  return useQuery<Outlet[]>({
    queryKey: ['outlets'],
    queryFn: async () => {
      const { data } = await api.get('/outlets')
      return data
    },
  })
}

export function useOutlet(id: string | undefined) {
  return useQuery<Outlet>({
    queryKey: ['outlets', id],
    queryFn: async () => {
      const { data } = await api.get(`/outlets/${id}`)
      return data
    },
    enabled: !!id,
  })
}

interface CreateOutletData {
  brandId: string
  name: string
  address?: string
  phone?: string
  timezone?: string
  openTime?: string
  closeTime?: string
  slotDurationMin?: number
  bufferMin?: number
  maxCoversPerSlot?: number
  largePartyThreshold?: number
  largePartyWeight?: number
}

export function useCreateOutlet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateOutletData) => {
      const res = await api.post('/outlets', data)
      return res.data as Outlet
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outlets'] })
      toast('success', 'Outlet created successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to create outlet'))
    },
  })
}

export function useUpdateOutlet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      await api.put(`/outlets/${id}`, data)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outlets'] })
      toast('success', 'Outlet updated successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update outlet'))
    },
  })
}

export function useDeleteOutlet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/outlets/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outlets'] })
      toast('success', 'Outlet removed')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to remove outlet'))
    },
  })
}
