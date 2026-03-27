import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'

// ─── Types ──────────────────────────────────────────────────────────

export interface PreShiftReport {
  outletId: string
  date: string
  shift: string
  generatedAt: string
  totalReservations: number
  totalCovers: number
  waitlistCount: number
  availableTables: number
  vipArrivals: VipArrival[]
  birthdayGuests: BirthdayGuest[]
  specialRequests: SpecialRequestAlert[]
  highRiskBookings: HighRiskBooking[]
  staffNotes: string[]
}

export interface VipArrival {
  guestName: string
  vipStatus: string
  visitCount: number
  reservationTime: string
  partySize: number
  notes: string | null
}

export interface BirthdayGuest {
  guestName: string
  reservationTime: string
  partySize: number
}

export interface SpecialRequestAlert {
  guestName: string
  reservationTime: string
  request: string
  dietaryRestrictions: string[]
}

export interface HighRiskBooking {
  guestName: string
  reservationTime: string
  noShowCount: number
  reason: string
}

export interface AutoTagRule {
  id: string
  tagName: string
  conditionType: string
  operator: string
  threshold: number
  isActive: boolean
}

export interface TableSuggestion {
  tableId: string
  tableNumber: string
  capacity: number
  fitScore: number
  floorName: string
  isCombination: boolean
  combinedTableIds: string[] | null
}

// ─── Pre-Shift Report ────────────────────────────────────────────

export function usePreShiftReport(outletId: string | null, date: string) {
  return useQuery<PreShiftReport>({
    queryKey: ['pre-shift-report', outletId, date],
    queryFn: async () => {
      const { data } = await api.get(`/reports/pre-shift?outletId=${outletId}&date=${date}`)
      return data
    },
    enabled: !!outletId && !!date,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ─── Auto-Tag Rules ─────────────────────────────────────────────

export function useAutoTagRules() {
  return useQuery<AutoTagRule[]>({
    queryKey: ['auto-tag-rules'],
    queryFn: async () => {
      const { data } = await api.get('/auto-tags/rules')
      return data
    },
  })
}

export function useUpsertAutoTagRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rule: Partial<AutoTagRule>) => {
      const { data } = await api.post('/auto-tags/rules', rule)
      return data
    },
    onSuccess: () => {
      toast('success', 'Auto-tag rule saved')
      qc.invalidateQueries({ queryKey: ['auto-tag-rules'] })
    },
    onError: (err) => toast('error', extractError(err, 'Failed to save rule')),
  })
}

export function useDeleteAutoTagRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ruleId: string) => {
      await api.delete(`/auto-tags/rules/${ruleId}`)
    },
    onSuccess: () => {
      toast('success', 'Auto-tag rule deleted')
      qc.invalidateQueries({ queryKey: ['auto-tag-rules'] })
    },
    onError: (err) => toast('error', extractError(err, 'Failed to delete rule')),
  })
}

export function useRunAutoTagEvaluation() {
  return useMutation({
    mutationFn: async (outletId?: string) => {
      await api.post('/auto-tags/evaluate', { outletId })
    },
    onSuccess: () => toast('success', 'Auto-tag evaluation started'),
    onError: (err) => toast('error', extractError(err, 'Failed to run evaluation')),
  })
}

// ─── Table Suggestions ──────────────────────────────────────────

export function useTableSuggestions(params: {
  outletId: string | null
  partySize: number
  start: string
  end: string
  enabled?: boolean
}) {
  return useQuery<TableSuggestion[]>({
    queryKey: ['table-suggestions', params.outletId, params.partySize, params.start],
    queryFn: async () => {
      const { data } = await api.get('/tables/suggest', {
        params: {
          outletId: params.outletId,
          partySize: params.partySize,
          start: params.start,
          end: params.end,
        },
      })
      return data
    },
    enabled: params.enabled !== false && !!params.outletId && params.partySize > 0 && !!params.start,
    staleTime: 30 * 1000,
  })
}

// ─── Notification Test ──────────────────────────────────────────

export function useTestNotification() {
  return useMutation({
    mutationFn: async (payload: { channel: string; recipient: string }) => {
      const { data } = await api.post('/notifications/test', payload)
      return data
    },
    onSuccess: () => toast('success', 'Test notification sent'),
    onError: (err) => toast('error', extractError(err, 'Failed to send test notification')),
  })
}
