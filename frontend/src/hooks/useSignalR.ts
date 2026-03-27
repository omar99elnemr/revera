import { useEffect, useRef } from 'react'
import * as signalR from '@microsoft/signalr'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore.ts'
import { useOutletStore } from '@/stores/outletStore.ts'
import { toast } from '@/stores/toastStore.ts'

export function useReservationHub() {
  const qc = useQueryClient()
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const outletId = useOutletStore(s => s.selectedOutletId)
  const connRef = useRef<signalR.HubConnection | null>(null)

  useEffect(() => {
    if (!isAuthenticated || !outletId) return
    const accessToken = localStorage.getItem('accessToken')
    if (!accessToken) return

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`/hubs/reservations?outletId=${outletId}`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build()

    connection.on('ReservationCreated', (_data: unknown) => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast('info', 'New reservation received')
    })

    connection.on('ReservationUpdated', (_data: unknown) => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    })

    connection.on('ReservationStatusChanged', (_data: unknown) => {
      qc.invalidateQueries({ queryKey: ['reservations'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['tables'] })
    })

    connection.on('TableStatusChanged', (_data: unknown) => {
      qc.invalidateQueries({ queryKey: ['tables'] })
    })

    connection.on('WaitlistUpdated', () => {
      qc.invalidateQueries({ queryKey: ['waitlist'] })
    })

    connection.start().catch(() => {
      // Silently fail - auto-reconnect will retry
    })

    connRef.current = connection

    return () => {
      connection.stop()
      connRef.current = null
    }
  }, [isAuthenticated, outletId, qc])

  return connRef
}
