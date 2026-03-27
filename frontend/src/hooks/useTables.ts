import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import type { Table } from '@/types/models.ts'

export function useTables(outletId: string | undefined) {
  return useQuery<Table[]>({
    queryKey: ['tables', outletId],
    queryFn: async () => {
      const { data } = await api.get(`/tables?outletId=${outletId}`)
      return data
    },
    enabled: !!outletId,
  })
}

export function useUpdateTablePosition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, posX, posY, rotation }: { id: string; posX: number; posY: number; rotation: number }) => {
      const res = await api.patch(`/tables/${id}/position`, { posX, posY, rotation })
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to move table'))
    },
  })
}

interface CreateTableData {
  floorId: string
  outletId: string
  tableNumber: string
  capacity: number
  minCapacity?: number
  shape?: string
  posX: number
  posY: number
  rotation?: number
  isCombinable?: boolean
  turnoverOverrideMin?: number
}

export function useCreateTable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateTableData) => {
      const res = await api.post('/tables', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', 'Table added successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to add table'))
    },
  })
}

interface UpdateTableData {
  tableNumber: string
  capacity: number
  minCapacity: number
  shape: string
  posX: number
  posY: number
  rotation: number
  isCombinable: boolean
  isActive: boolean
  turnoverOverrideMin?: number | null
}

export function useUpdateTable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateTableData }) => {
      const res = await api.put(`/tables/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', 'Table updated')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update table'))
    },
  })
}

export function useDeleteTable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/tables/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      toast('success', 'Table deleted')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to delete table'))
    },
  })
}
