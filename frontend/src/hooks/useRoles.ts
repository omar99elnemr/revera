import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'

export interface RoleDto {
  id: string
  name: string
  description: string | null
  isSystem: boolean
  permissions: string // JSON string
  userCount: number
}

export interface PermissionDef {
  key: string
  label: string
}

export interface PermissionGroup {
  group: string
  permissions: PermissionDef[]
}

export function useRoles() {
  return useQuery<RoleDto[]>({
    queryKey: ['roles'],
    queryFn: async () => {
      const { data } = await api.get('/roles')
      return data
    },
  })
}

export function usePermissions() {
  return useQuery<Record<string, PermissionGroup>>({
    queryKey: ['permissions'],
    queryFn: async () => {
      const { data } = await api.get('/roles/permissions')
      return data
    },
    staleTime: 1000 * 60 * 60, // permissions rarely change
  })
}

export function useCreateRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: { name: string; description?: string; permissions: string[] }) => {
      const res = await api.post('/roles', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['roles'] })
      toast('success', 'Role created successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to create role'))
    },
  })
}

export function useUpdateRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name?: string; description?: string; permissions?: string[] } }) => {
      const res = await api.put(`/roles/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['roles'] })
      toast('success', 'Role updated successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update role'))
    },
  })
}

export function useDeleteRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/roles/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['roles'] })
      toast('success', 'Role deleted successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to delete role'))
    },
  })
}
