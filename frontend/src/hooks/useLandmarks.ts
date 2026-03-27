import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'

export interface Landmark {
  id: string
  floorId: string
  type: string
  label: string | null
  posX: number
  posY: number
  width: number
  height: number
  rotation: number
  color: string | null
}

export function useLandmarks(floorId: string | null) {
  return useQuery<Landmark[]>({
    queryKey: ['landmarks', floorId],
    queryFn: async () => {
      const { data } = await api.get(`/landmarks?floorId=${floorId}`)
      return data
    },
    enabled: !!floorId,
  })
}

export function useCreateLandmark() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: { floorId: string; type: string; label?: string; posX: number; posY: number; width?: number; height?: number; color?: string }) => {
      const res = await api.post('/landmarks', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landmarks'] })
    },
    onError: (err: unknown) => toast('error', extractError(err, 'Failed to add landmark')),
  })
}

export function useUpdateLandmark() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Landmark> }) => {
      const res = await api.put(`/landmarks/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landmarks'] })
    },
    onError: (err: unknown) => toast('error', extractError(err, 'Failed to update landmark')),
  })
}

export function useDeleteLandmark() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/landmarks/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landmarks'] })
      toast('success', 'Landmark removed')
    },
    onError: (err: unknown) => toast('error', extractError(err, 'Failed to delete landmark')),
  })
}
