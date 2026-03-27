import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'

export interface UserDto {
  id: string
  username: string
  email: string
  name: string
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
  roles: { roleName: string; brandId: string | null; outletId: string | null }[]
}

export function useUsers(search?: string) {
  return useQuery<UserDto[]>({
    queryKey: ['users', search],
    queryFn: async () => {
      const { data } = await api.get('/users', { params: search ? { search } : {} })
      return data
    },
  })
}

interface CreateUserData {
  username: string
  email: string
  password?: string
  name: string
  role: string
  brandId?: string
  outletId?: string
  outletIds?: string[]
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateUserData) => {
      const res = await api.post('/users', data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast('success', 'User created successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to create user'))
    },
  })
}

export function useResetUserPassword() {
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/users/reset-password/${id}`)
      return res.data
    },
    onSuccess: () => {
      toast('success', 'Password has been reset to the default password')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to reset password'))
    },
  })
}

interface UpdateUserData {
  name: string
  isActive: boolean
  newPassword?: string
  role?: string
  brandId?: string
  outletId?: string
  outletIds?: string[]
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateUserData }) => {
      const res = await api.put(`/users/${id}`, data)
      return res.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast('success', 'User updated successfully')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to update user'))
    },
  })
}

export function useDeactivateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/users/${id}`)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast('success', 'User deactivated')
    },
    onError: (err: unknown) => {
      toast('error', extractError(err, 'Failed to deactivate user'))
    },
  })
}
