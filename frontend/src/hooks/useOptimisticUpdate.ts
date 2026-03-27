import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

/**
 * Hook for optimistic updates on reservation/table status changes.
 * Applies the change immediately to the UI cache, then rolls back on API error.
 */
export function useOptimisticUpdate() {
  const queryClient = useQueryClient()

  const optimisticUpdate = useCallback(
    async <T>({
      queryKey,
      updateFn,
      apiFn,
    }: {
      queryKey: readonly unknown[]
      updateFn: (old: T) => T
      apiFn: () => Promise<unknown>
    }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey })

      // Snapshot previous value
      const previousData = queryClient.getQueryData<T>(queryKey)

      // Optimistically update
      if (previousData !== undefined) {
        queryClient.setQueryData<T>(queryKey, updateFn(previousData))
      }

      try {
        await apiFn()
        // Invalidate to get server truth
        queryClient.invalidateQueries({ queryKey })
      } catch (error) {
        // Rollback on error
        if (previousData !== undefined) {
          queryClient.setQueryData<T>(queryKey, previousData)
        }
        throw error
      }
    },
    [queryClient]
  )

  return { optimisticUpdate }
}
