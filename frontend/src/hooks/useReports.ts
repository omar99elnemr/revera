import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api.ts'

interface ReportFilters {
  outletId: string
  from: string
  to: string
}

export interface ReportSummary {
  totalReservations: number
  confirmedCount: number
  cancelledCount: number
  noShowCount: number
  completedCount: number
  totalCovers: number
  avgPartySize: number
  cancellationRate: number
  noShowRate: number
  totalRevenue: number
  avgSpendPerCover: number
  sourceBreakdown: { walkIn: number; online: number; phone: number; hostess: number }
}

export interface DailyCover {
  date: string
  reservations: number
  covers: number
}

export interface HourlySlot {
  hour: number
  label: string
  reservations: number
  covers: number
}

export interface TopGuest {
  guestId: string
  name: string
  phone: string | null
  vipStatus: string
  visits: number
  totalCovers: number
}

export interface TableUtil {
  tableId: string
  tableNumber: string
  capacity: number
  bookings: number
}

export interface DayOfWeek {
  day: string
  dayIndex: number
  reservations: number
  covers: number
}

export function useReportSummary(filters: ReportFilters) {
  return useQuery<ReportSummary>({
    queryKey: ['reports', 'summary', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/summary', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export function useDailyCovers(filters: ReportFilters) {
  return useQuery<DailyCover[]>({
    queryKey: ['reports', 'daily-covers', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/daily-covers', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export function useHourlyDistribution(filters: ReportFilters) {
  return useQuery<HourlySlot[]>({
    queryKey: ['reports', 'hourly', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/hourly-distribution', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export function useTopGuests(filters: ReportFilters) {
  return useQuery<TopGuest[]>({
    queryKey: ['reports', 'top-guests', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/top-guests', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export function useTableUtilization(filters: ReportFilters) {
  return useQuery<TableUtil[]>({
    queryKey: ['reports', 'table-util', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/table-utilization', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export interface TopSpender {
  guestId: string
  name: string
  phone: string | null
  vipStatus: string
  totalSpent: number
  visits: number
  lifetimeSpend: number
}

export function useTopSpenders(filters: ReportFilters) {
  return useQuery<TopSpender[]>({
    queryKey: ['reports', 'top-spenders', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/top-spenders', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export function useDayOfWeek(filters: ReportFilters) {
  return useQuery<DayOfWeek[]>({
    queryKey: ['reports', 'day-of-week', filters],
    queryFn: async () => {
      const { data } = await api.get('/reports/day-of-week', { params: filters })
      return data
    },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

// ── New Report Hooks ──

export interface NewCustomersMonth { year: number; month: number; label: string; count: number }

export function useNewCustomersPerMonth(filters: { from: string; to: string }) {
  return useQuery<NewCustomersMonth[]>({
    queryKey: ['reports', 'new-customers', filters],
    queryFn: async () => { const { data } = await api.get('/reports/new-customers-per-month', { params: filters }); return data },
    enabled: !!filters.from && !!filters.to,
  })
}

export interface WalkinVsReserved { date: string; walkins: number; reserved: number; walkinCovers: number; reservedCovers: number }

export function useWalkinsVsReserved(filters: ReportFilters) {
  return useQuery<WalkinVsReserved[]>({
    queryKey: ['reports', 'walkins-vs-reserved', filters],
    queryFn: async () => { const { data } = await api.get('/reports/walkins-vs-reserved', { params: filters }); return data },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export interface AttendedVsWalkins { totalAttended: number; totalAttendedCovers: number; walkinAttended: number; walkinCovers: number; reservedAttended: number; reservedCovers: number; noShows: number; cancelled: number }

export function useAttendedVsWalkins(filters: ReportFilters) {
  return useQuery<AttendedVsWalkins>({
    queryKey: ['reports', 'attended-vs-walkins', filters],
    queryFn: async () => { const { data } = await api.get('/reports/attended-vs-walkins', { params: filters }); return data },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export interface RegularVsNew { year: number; month: number; label: string; totalGuests: number; newGuests: number; returningGuests: number; totalReservations: number }

export function useRegularVsNew(filters: ReportFilters) {
  return useQuery<RegularVsNew[]>({
    queryKey: ['reports', 'regular-vs-new', filters],
    queryFn: async () => { const { data } = await api.get('/reports/regular-vs-new', { params: filters }); return data },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export interface MonthlyVisit { year: number; month: number; label: string; reservations: number; covers: number; walkins: number; online: number; revenue: number }

export function useMonthlyVisits(filters: ReportFilters) {
  return useQuery<MonthlyVisit[]>({
    queryKey: ['reports', 'monthly-visits', filters],
    queryFn: async () => { const { data } = await api.get('/reports/monthly-visits', { params: filters }); return data },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export interface AdvancedRevenue {
  totalRevenue: number; totalReservations: number; totalCovers: number; avgPerCover: number; avgPerReservation: number
  bySource: { source: string; count: number; revenue: number; covers: number }[]
  byType: { type: string; count: number; revenue: number; covers: number }[]
  dailyRevenue: { date: string; reservations: number; covers: number; revenue: number }[]
}

export function useAdvancedRevenue(filters: ReportFilters) {
  return useQuery<AdvancedRevenue>({
    queryKey: ['reports', 'advanced-revenue', filters],
    queryFn: async () => { const { data } = await api.get('/reports/advanced-revenue', { params: filters }); return data },
    enabled: !!filters.outletId && !!filters.from && !!filters.to,
  })
}

export interface AllCustomer { id: string; name: string; phone: string | null; email: string | null; vipStatus: string; visitCount: number; noShowCount: number; cancellationCount: number; lifetimeSpend: number | null; averageSpend: number; lastVisitAt: string | null; isBlocked: boolean; createdAt: string }

export function useAllCustomers(filters: { vipStatus?: string; sortBy?: string; limit?: number }) {
  return useQuery<AllCustomer[]>({
    queryKey: ['reports', 'all-customers', filters],
    queryFn: async () => { const { data } = await api.get('/reports/all-customers', { params: filters }); return data },
  })
}

export interface VenueTotals { outletId: string; outletName: string; total: number; completed: number; cancelled: number; noShow: number; covers: number; revenue: number }

export function useVenueTotals(filters: { from: string; to: string }) {
  return useQuery<VenueTotals[]>({
    queryKey: ['reports', 'venue-totals', filters],
    queryFn: async () => { const { data } = await api.get('/reports/venue-totals', { params: filters }); return data },
    enabled: !!filters.from && !!filters.to,
  })
}
