import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api.ts'

export interface DashboardStats {
  todayReservations: number
  todayCovers: number
  yesterdayReservations: number
  yesterdayCovers: number
  availableTables: number
  totalTables: number
  waitlistCount: number
  totalGuests: number
  newCustomersThisWeek: number
  newCustomersLastWeek: number
  totalRevenue: number
  range: 'today' | 'week' | 'month' | 'custom'
  rangeLabel: string
  rangeStart: string
  rangeEnd: string
  noShowRate: number
  upcomingReservations: UpcomingReservation[]
  weekChart: WeekChartItem[]
  statusDistribution: StatusDistItem[]
  todayReservationsList: TodayReservation[]
  pendingConfirmation: PendingItem[]
  futureUnconfirmed: FutureUnconfirmedItem[]
}

export interface WeekChartItem {
  date: string
  day: string
  reservations: number
  walkIns: number
  covers: number
}

export interface StatusDistItem {
  status: string
  count: number
}

export interface UpcomingReservation {
  id: string
  guestName: string
  partySize: number
  reservationStart: string
  confirmationCode: string
  status: string
  tables: string[]
}

export interface TodayReservation {
  id: string
  guestName: string
  guestPhone: string | null
  partySize: number
  reservationStart: string
  confirmationCode: string
  status: string
  source: string
  tableName: string | null
}

export interface PendingItem {
  id: string
  guestName: string
  partySize: number
  reservationStart: string
  tableName: string | null
}

export interface FutureUnconfirmedItem {
  id: string
  guestName: string
  guestPhone: string | null
  partySize: number
  reservationStart: string
  source: string
}

export interface OutletBreakdown {
  id: string
  name: string
  totalReservations: number
  todayReservations: number
  todayCovers: number
}

export interface DashboardRangeFilters {
  range: 'today' | 'week' | 'month' | 'custom'
  anchorDate?: string
  from?: string
  to?: string
}

export function useDashboardStats(outletId: string | undefined, filters: DashboardRangeFilters) {
  return useQuery<DashboardStats>({
    queryKey: ['dashboard', 'stats', outletId, filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.set('outletId', String(outletId))
      params.set('range', filters.range)
      if (filters.anchorDate) params.set('anchorDate', filters.anchorDate)
      if (filters.from) params.set('from', filters.from)
      if (filters.to) params.set('to', filters.to)
      const { data } = await api.get(`/dashboard/stats?${params.toString()}`)
      return data
    },
    enabled: !!outletId,
    refetchInterval: 30_000,
  })
}

export function useOutletBreakdown(enabled: boolean) {
  return useQuery<OutletBreakdown[]>({
    queryKey: ['dashboard', 'outlet-breakdown'],
    queryFn: async () => {
      const { data } = await api.get('/dashboard/outlet-breakdown')
      return data
    },
    enabled,
    refetchInterval: 60_000,
  })
}
