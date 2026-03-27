import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import type { Floor } from '@/types/models.ts'

export function useFloors(outletId: string | undefined) {
  return useQuery<Floor[]>({
    queryKey: ['floors', outletId],
    queryFn: async () => {
      const { data } = await api.get(`/floors?outletId=${outletId}`)
      return data
    },
    enabled: !!outletId,
  })
}

export function useCreateFloor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: { outletId: string; name: string; sortOrder: number; canvasWidth?: number; canvasHeight?: number }) => {
      const res = await api.post('/floors', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['floors'] })
      toast('success', 'Floor created')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to create floor'))
    },
  })
}

export function useUpdateFloor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name?: string; sortOrder?: number; canvasWidth?: number; canvasHeight?: number } }) => {
      const res = await api.put(`/floors/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['floors'] })
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update floor'))
    },
  })
}

export function useDeleteFloor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/floors/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['floors'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', 'Floor deleted')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to delete floor'))
    },
  })
}
