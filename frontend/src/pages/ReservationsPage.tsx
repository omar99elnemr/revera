import { useState, useRef, useEffect } from 'react'
import { Plus, Search, ChevronLeft, ChevronRight, Loader2, MoreHorizontal, Check, X, UserCheck, Clock, List, CalendarClock, Footprints, Pencil, Eye, Star, History, CalendarDays, LayoutGrid, Tag, MoreVertical, Edit2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useReservations, useUpdateReservationStatus, useCreateReservation, useReservationDetail, useUpdateReservation, useAssignTable } from '@/hooks/useReservations.ts'
import { useGuests } from '@/hooks/useGuests.ts'
import { useTables } from '@/hooks/useTables.ts'
import { useFloors } from '@/hooks/useFloors.ts'
import { useLandmarks } from '@/hooks/useLandmarks.ts'
import { Modal } from '@/components/ui/Modal.tsx'
import { SlidePanel } from '@/components/ui/SlidePanel.tsx'
import { PhoneInput } from '@/components/ui/PhoneInput.tsx'
import { extractError } from '@/lib/extractError.ts'
import { cn } from '@/lib/utils.ts'
import api from '@/lib/api.ts'
import type { Reservation } from '@/types/models.ts'

interface TagDef { id: string; name: string; color: string; scope: string; isActive: boolean }

function useTagDefinitions(scope?: string) {
  return useQuery<TagDef[]>({
    queryKey: ['tags', scope],
    queryFn: async () => { const { data } = await api.get('/tags', { params: scope ? { scope } : {} }); return data },
  })
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Requested', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Seated', label: 'Checked In' },
  { value: 'Completed', label: 'Checked Out' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'NoShow', label: 'No Show' },
]

const statusColors: Record<string, string> = {
  Requested: 'bg-blue-100 text-blue-700',
  Confirmed: 'bg-emerald-100 text-emerald-700',
  Seated: 'bg-orange-100 text-orange-700',
  Completed: 'bg-stone-100 text-stone-600',
  Cancelled: 'bg-red-100 text-red-700',
  NoShow: 'bg-rose-100 text-rose-700',
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-EG', { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' })
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })
}

export function ReservationsPage() {
  const { selectedOutletId } = useOutletStore()
  const [search, setSearch] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [allDates, setAllDates] = useState(false)
  const [status, setStatus] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [page, setPage] = useState(1)
  const [showCreate, setShowCreate] = useState(false)
  const [showWalkIn, setShowWalkIn] = useState(false)
  const [viewMode, setViewMode] = useState<'table' | 'timeline' | 'calendar' | 'map'>('map')
  const [createPreselectedTable, setCreatePreselectedTable] = useState<import('@/types/models.ts').Table | null>(null)
  const [createDefaultSource, setCreateDefaultSource] = useState<string | undefined>(undefined)
  const [actionMenu, setActionMenu] = useState<string | null>(null)
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null)
  const [checkoutId, setCheckoutId] = useState<string | null>(null)
  const [checkoutAmount, setCheckoutAmount] = useState('')
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null)

  const { data: resTags } = useTagDefinitions('Reservation')

  const { data, isLoading, isFetching } = useReservations({
    outletId: selectedOutletId ?? '',
    date: allDates ? undefined : date,
    status: status || undefined,
    search: search || undefined,
    tagId: tagFilter || undefined,
    page,
    pageSize: 20,
  })

  const updateStatus = useUpdateReservationStatus()

  const reservations = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / 20)

  const handleStatusChange = (id: string, newStatus: string, attendedMale?: number, attendedFemale?: number, attendedChildren?: number) => {
    if (newStatus === 'Completed') {
      setCheckoutId(id)
      setCheckoutAmount('')
    } else {
      updateStatus.mutate({ id, status: newStatus, attendedMale, attendedFemale, attendedChildren })
    }
    setActionMenu(null)
  }

  // Date navigation
  const shiftDate = (days: number) => {
    const d = new Date(date)
    d.setDate(d.getDate() + days)
    setDate(d.toISOString().split('T')[0])
    setPage(1)
  }

  const isToday = date === new Date().toISOString().split('T')[0]

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Reservations</h1>
          <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
            {total} reservation{total !== 1 ? 's' : ''} for {new Date(date + 'T00:00:00').toLocaleDateString('en-EG', { weekday: 'long', day: 'numeric', month: 'long' })}
            {isFetching && <Loader2 size={14} className="animate-spin text-orange-400" />}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex rounded-lg bg-gray-100 p-0.5">
            <button onClick={() => setViewMode('map')} title="Map"
              className={cn('p-2 rounded-md transition', viewMode === 'map' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400')}>
              <LayoutGrid size={16} />
            </button>
            <button onClick={() => setViewMode('table')} title="List"
              className={cn('p-2 rounded-md transition', viewMode === 'table' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400')}>
              <List size={16} />
            </button>
            <button onClick={() => setViewMode('timeline')} title="Timeline"
              className={cn('p-2 rounded-md transition', viewMode === 'timeline' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400')}>
              <CalendarClock size={16} />
            </button>
            <button onClick={() => setViewMode('calendar')} title="Calendar"
              className={cn('p-2 rounded-md transition', viewMode === 'calendar' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400')}>
              <CalendarDays size={16} />
            </button>
          </div>
          <button
            onClick={() => setShowWalkIn(true)}
            className="flex items-center gap-2 rounded-xl bg-white border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            <Footprints size={16} />
            Walk-in
          </button>
          <button
            onClick={() => { setViewMode('map'); setShowCreate(true) }}
            className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition"
          >
            <Plus size={18} />
            New Reservation
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Date navigation */}
        <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-1 py-1">
          <button onClick={() => shiftDate(-1)} className="p-2 rounded-lg hover:bg-gray-100 transition text-gray-500" disabled={allDates}>
            <ChevronLeft size={16} />
          </button>
          <input
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setPage(1) }}
            disabled={allDates}
            className={cn("px-2 py-1 text-sm border-0 focus:outline-none bg-transparent", allDates && "opacity-50")}
          />
          <button onClick={() => shiftDate(1)} className="p-2 rounded-lg hover:bg-gray-100 transition text-gray-500" disabled={allDates}>
            <ChevronRight size={16} />
          </button>
          {!isToday && !allDates && (
            <button
              onClick={() => { setDate(new Date().toISOString().split('T')[0]); setPage(1) }}
              className="px-3 py-1 text-xs font-medium text-orange-600 hover:bg-orange-50 rounded-lg transition"
            >
              Today
            </button>
          )}
          <label className="flex items-center gap-1.5 px-3 py-1 text-sm text-gray-600 border-l border-gray-200 ml-1">
            <input 
              type="checkbox" 
              checked={allDates} 
              onChange={e => setAllDates(e.target.checked)}
              className="rounded text-orange-500 focus:ring-orange-500/20"
            />
            All Dates
          </label>
        </div>

        {/* Status filter */}
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
        >
          {statusOptions.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>

        {/* Tag filter */}
        {resTags && resTags.length > 0 && (
          <select
            value={tagFilter}
            onChange={(e) => { setTagFilter(e.target.value); setPage(1) }}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
          >
            <option value="">All Tags</option>
            {resTags.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        )}

        {/* Search */}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search guest, phone, or code..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition"
          />
        </div>
      </div>

      {/* Content */}
      {isLoading && !data ? (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-orange-500" />
        </div>
      ) : viewMode === 'map' ? (
        <MapView
          outletId={selectedOutletId ?? ''}
          date={date}
          reservations={reservations}
          onStatusChange={handleStatusChange}
          onSelectReservation={setSelectedReservationId}
          onRequestCreate={(table) => { setCreatePreselectedTable(table ?? null); setShowCreate(true) }}
          hoveredTableId={hoveredTableId}
        />
      ) : viewMode === 'timeline' ? (
        <TimelineView reservations={reservations} onStatusChange={handleStatusChange} />
      ) : viewMode === 'calendar' ? (
        <CalendarView date={date} reservations={reservations} onDateChange={(d) => { setDate(d); setPage(1) }} onSelectReservation={setSelectedReservationId} />
      ) : reservations.length === 0 && !isFetching ? (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm py-20 text-center">
          <div className="text-gray-300 mb-3">
            <Clock size={40} className="mx-auto" />
          </div>
          <p className="text-gray-500 text-sm">No reservations found for this date.</p>
          <button
            onClick={() => { setViewMode('map'); setShowCreate(true) }}
            className="mt-4 text-sm font-medium text-orange-600 hover:text-orange-700 transition"
          >
            Create a new reservation
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Guest</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Time</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Party</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Code</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reservations.map((r) => (
                  <tr key={r.id} onClick={() => setSelectedReservationId(r.id)} className="hover:bg-gray-50/50 transition-colors cursor-pointer">
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-medium text-gray-900">{r.guestName ?? 'Walk-in'}</p>
                      {r.guestPhone && <p className="text-xs text-gray-400 mt-0.5">{r.guestPhone}</p>}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-sm text-gray-900">{formatTime(r.reservationStart)}</p>
                      <p className="text-xs text-gray-400">{formatDate(r.reservationStart)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-sm font-semibold text-gray-700">
                        {r.partySize}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs font-mono bg-gray-100 text-gray-600 px-2 py-1 rounded">{r.confirmationCode}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-gray-500">{r.source}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
                        statusColors[r.status] ?? 'bg-gray-100 text-gray-600',
                      )}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="relative inline-block">
                        <button
                          onClick={(e) => { e.stopPropagation(); setActionMenu(actionMenu === r.id ? null : r.id) }}
                          className="p-1.5 rounded-lg hover:bg-gray-100 transition text-gray-400 hover:text-gray-600"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                        {actionMenu === r.id && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setActionMenu(null) }} />
                            <div className="absolute right-0 top-full mt-1 z-20 w-44 bg-white rounded-xl border border-gray-200 shadow-lg py-1.5">
                              <button
                                onClick={(e) => { e.stopPropagation(); setSelectedReservationId(r.id); setActionMenu(null) }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                              >
                                <Eye size={14} /> View Details
                              </button>
                              {r.status === 'Requested' && (
                                <button
                                  onClick={() => handleStatusChange(r.id, 'Confirmed')}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-emerald-600 hover:bg-emerald-50"
                                >
                                  <Check size={14} /> Confirm
                                </button>
                              )}
                              {r.status === 'Confirmed' && (
                                <button
                                  onClick={() => handleStatusChange(r.id, 'Seated')}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                >
                                  <UserCheck size={14} /> Check In
                                </button>
                              )}
                              {r.status === 'Seated' && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); setCheckoutId(r.id); setCheckoutAmount(''); setActionMenu(null) }}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                >
                                  <Check size={14} /> Checkout
                                </button>
                              )}
                              {(r.status === 'Requested' || r.status === 'Confirmed' || r.status === 'Seated') && (
                                <button
                                  onClick={() => handleStatusChange(r.id, 'Cancelled')}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                >
                                  <X size={14} /> Cancel
                                </button>
                              )}
                              {r.status === 'Cancelled' && (
                                <button
                                  onClick={() => handleStatusChange(r.id, 'Confirmed')}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-amber-700 hover:bg-amber-50"
                                >
                                  <Check size={14} /> Undo Cancel
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
              <p className="text-xs text-gray-500">
                Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
              </p>
              <div className="flex gap-1">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Reservation Panel */}
      {showCreate && (
        <CreateReservationModal
          outletId={selectedOutletId ?? ''}
          defaultDate={date}
          preselectedTable={createPreselectedTable}
          defaultSource={createDefaultSource}
          onClose={() => { setShowCreate(false); setCreatePreselectedTable(null); setCreateDefaultSource(undefined) }}
          onHoverTable={setHoveredTableId}
        />
      )}
      {/* Walk-in — opens same panel with Walk-in defaults */}
      {showWalkIn && (
        <CreateReservationModal
          outletId={selectedOutletId ?? ''}
          defaultDate={date}
          defaultSource="WalkIn"
          defaultTime={new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}
          isWalkIn
          onClose={() => setShowWalkIn(false)}
        />
      )}
      {/* Reservation Detail Modal */}
      {selectedReservationId && (
        <ReservationDetailModal
          reservationId={selectedReservationId}
          outletId={selectedOutletId ?? ''}
          onClose={() => setSelectedReservationId(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      {/* Checkout / Complete Dialog */}
      {checkoutId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setCheckoutId(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Complete Reservation</h3>
            <p className="text-sm text-gray-500 mb-4">Enter the total amount spent by the guest (optional).</p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Amount Spent (EGP)</label>
              <input
                type="number"
                value={checkoutAmount}
                onChange={e => setCheckoutAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-11 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
                autoFocus
                step="0.01"
                min="0"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setCheckoutId(null)} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
              <button
                onClick={() => {
                  const amt = checkoutAmount ? parseFloat(checkoutAmount) : undefined
                  updateStatus.mutate({ id: checkoutId, status: 'Completed', amountSpent: amt && amt > 0 ? amt : undefined })
                  setCheckoutId(null)
                }}
                className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-emerald-500 hover:bg-emerald-600 shadow-sm transition"
              >
                Complete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CreateReservationModal({ outletId, defaultDate, preselectedTable, defaultSource, defaultTime, isWalkIn, onClose, onHoverTable }: {
  outletId: string; defaultDate: string; preselectedTable?: import('@/types/models.ts').Table | null
  defaultSource?: string; defaultTime?: string; isWalkIn?: boolean; onClose: () => void; onHoverTable?: (id: string | null) => void
}) {
  // ── Guest search-first state (unified: search first → select or add new) ──
  const [guestId, setGuestId] = useState('')
  const [guestSearch, setGuestSearch] = useState('')
  const [isNewGuest, setIsNewGuest] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newGender, setNewGender] = useState('')
  const [newDob, setNewDob] = useState('')

  // ── Reservation fields ──
  const [partySize, setPartySize] = useState(preselectedTable?.minCapacity ?? 2)
  const [dateStr, setDateStr] = useState(defaultDate)
  const [time, setTime] = useState(defaultTime ?? '19:00')
  const [source, setSource] = useState(defaultSource ?? 'Phone')
  const [reservationType, setReservationType] = useState('DineIn')
  const [seatingType, setSeatingType] = useState<'Seated' | 'Standing'>('Seated')
  const [durationMinutes, setDurationMinutes] = useState(90)
  const [depositAmount, setDepositAmount] = useState('')
  const [roomNo, setRoomNo] = useState('')
  const [membershipNo, setMembershipNo] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')
  const [internalNotes, setInternalNotes] = useState('')
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>(preselectedTable ? [preselectedTable.id] : [])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [newGuestTagIds, setNewGuestTagIds] = useState<string[]>([])

  const { data: guestsData } = useGuests({ search: guestSearch || undefined, pageSize: 8 })
  const { data: tablesData } = useTables(outletId)
  const { data: floors } = useFloors(outletId)
  const { data: reservationTags } = useTagDefinitions('Reservation')
  const { data: guestTagDefs } = useTagDefinitions('Guest')
  const createMutation = useCreateReservation()

  const guests = guestsData?.data ?? []
  const availableTables = (tablesData ?? []).filter(t => t.isActive)

  useEffect(() => {
    return () => onHoverTable?.(null)
  }, [onHoverTable])

  const toggleTable = (id: string) => {
    setSelectedTableIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const clearGuest = () => {
    setGuestId('')
    setGuestSearch('')
    setIsNewGuest(false)
    setNewName('')
    setNewPhone('')
    setNewEmail('')
    setNewGender('')
    setNewDob('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const reservationStart = new Date(`${dateStr}T${time}:00`).toISOString()
    createMutation.mutate(
      {
        guestId: !isNewGuest && guestId ? guestId : undefined,
        guestName: isNewGuest ? newName : undefined,
        guestPhone: isNewGuest ? (newPhone || undefined) : undefined,
        guestEmail: isNewGuest ? (newEmail || undefined) : undefined,
        guestTagIds: isNewGuest && newGuestTagIds.length > 0 ? newGuestTagIds : undefined,
        outletId,
        partySize,
        reservationStart,
        source,
        type: reservationType,
        specialRequests: specialRequests || undefined,
        internalNotes: internalNotes || undefined,
        tableIds: selectedTableIds,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
      },
      { onSuccess: () => onClose() },
    )
  }

  const inputCls = 'w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none'

  const errorMsg = createMutation.error ? extractError(createMutation.error, 'Failed to create reservation') : null

  return (
    <SlidePanel isOpen onClose={onClose} title={isWalkIn ? 'Quick Walk-in' : preselectedTable ? `Reserve ${preselectedTable.tableNumber}` : 'New Reservation'} width="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>
        )}

        {/* Pre-selected table banner */}
        {preselectedTable && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 px-4 py-3 flex items-center gap-3">
            <LayoutGrid size={16} className="text-orange-500 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-gray-800">{preselectedTable.tableNumber}</p>
              <p className="text-xs text-gray-500">{preselectedTable.minCapacity}–{preselectedTable.capacity} covers · {preselectedTable.shape}</p>
            </div>
          </div>
        )}

        {/* Walk-in hint */}
        {isWalkIn && (
          <p className="text-sm text-gray-500">Add a walk-in guest immediately. Status will be set to Confirmed.</p>
        )}

        {/* ═══ Unified Guest Search / New Guest ═══ */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100">Guest Details:</h3>

          {!isNewGuest ? (
            /* Search-first approach: type name or phone to find guest */
            <div className="relative">
              <div className="relative">
                <input type="text" value={guestSearch}
                  onChange={(e) => { setGuestSearch(e.target.value); setGuestId('') }}
                  placeholder="Search guest by name or phone..."
                  className={cn(inputCls, 'pr-10', guestId ? 'border-orange-400 bg-orange-50/30' : '')} />
                <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
              
              {guestId && (
                <div className="flex items-center justify-between mt-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
                  <span className="text-xs font-medium text-orange-700">✓ Guest selected: {guestSearch}</span>
                  <button type="button" onClick={clearGuest} className="text-xs text-orange-600 font-medium hover:text-orange-700 underline">Clear</button>
                </div>
              )}

              {/* Dropdown results */}
              {guestSearch && guestSearch.length >= 2 && !guestId && (
                <div className="absolute z-10 left-0 right-0 mt-1 border border-zinc-200 rounded-xl bg-white shadow-lg max-h-52 overflow-y-auto">
                  {guests.length > 0 ? (
                    <>
                      {guests.map(g => (
                        <button key={g.id} type="button"
                          onClick={() => { setGuestId(g.id); setGuestSearch(g.name) }}
                          className="w-full px-4 py-2.5 text-left text-sm hover:bg-orange-50 transition flex items-center justify-between gap-2 border-b border-gray-50 last:border-0">
                          <div>
                            <span className="font-medium text-zinc-900">{g.name}</span>
                            {g.vipStatus !== 'None' && (
                              <span className="ml-2 text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">{g.vipStatus}</span>
                            )}
                          </div>
                          <span className="text-zinc-400 text-xs">{g.phone ?? g.email ?? ''}</span>
                        </button>
                      ))}
                      {/* Always show add-new option at bottom */}
                      <button type="button" onClick={() => { setIsNewGuest(true); setNewName(guestSearch); setGuestSearch('') }}
                        className="w-full px-4 py-2.5 text-left text-sm text-orange-600 font-medium hover:bg-orange-50/50 border-t border-zinc-100 flex items-center gap-2">
                        <Plus size={14} /> Add "{guestSearch}" as new guest
                      </button>
                    </>
                  ) : (
                    <div className="px-4 py-3 text-center">
                      <p className="text-sm text-gray-500 mb-2">No guests found</p>
                      <button type="button" onClick={() => { setIsNewGuest(true); setNewName(guestSearch); setGuestSearch('') }}
                        className="text-sm text-orange-600 font-semibold hover:text-orange-700 flex items-center gap-1 mx-auto">
                        <Plus size={14} /> Add as new guest
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* New Guest Form */
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-orange-600 flex items-center gap-1"><Plus size={12} /> New Guest</span>
                <button type="button" onClick={clearGuest} className="text-xs text-zinc-500 hover:text-zinc-700 underline">Back to search</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Full Name *</label>
                  <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Full name" required className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Mobile *</label>
                  <PhoneInput value={newPhone} onChange={setNewPhone} required placeholder="Phone number" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Email</label>
                  <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="Email (optional)" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Gender</label>
                  <select value={newGender} onChange={e => setNewGender(e.target.value)} className={inputCls}>
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">Date of Birth</label>
                <input type="date" value={newDob} onChange={e => setNewDob(e.target.value)} className={inputCls} />
              </div>
              {/* Guest tags for new guests */}
              {guestTagDefs && guestTagDefs.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1.5">Customer Tags</label>
                  <div className="flex flex-wrap gap-1.5">
                    {guestTagDefs.map(t => (
                      <button key={t.id} type="button" onClick={() => setNewGuestTagIds(prev => prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id])}
                        className={cn('px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all',
                          newGuestTagIds.includes(t.id) ? 'text-white border-transparent shadow-sm' : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300')}
                        style={newGuestTagIds.includes(t.id) ? { backgroundColor: t.color, borderColor: t.color } : {}}>
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ═══ Reservation Details ═══ */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-100 flex items-center justify-between">
            Reservation Details:
          </h3>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Covers</label>
              <input type="number" min={1} max={50} value={partySize} onChange={e => setPartySize(Number(e.target.value))} required className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Type</label>
              <select value={reservationType} onChange={e => setReservationType(e.target.value)} className={inputCls}>
                <option value="DineIn">Checked In</option>
                <option value="Event">Event</option>
                <option value="PrivateDining">Private Dining</option>
                <option value="Lounge">Lounge</option>
                <option value="Birthday">Birthday</option>
                <option value="Corporate">Corporate</option>
                <option value="Group">Group</option>
                <option value="Takeaway">Takeaway</option>
                <option value="Inhouse">Inhouse</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-2">Method</label>
              <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-zinc-700">
                  <input type="radio" name="source" value="Phone" checked={source === 'Phone'} onChange={() => setSource('Phone')} className="accent-orange-500" />
                  Phone
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-zinc-700">
                  <input type="radio" name="source" value="WalkIn" checked={source === 'WalkIn'} onChange={() => setSource('WalkIn')} className="accent-orange-500" />
                  Walk-in
                </label>
                {(source !== 'Phone' && source !== 'WalkIn') && (
                  <label className="flex items-center gap-2 cursor-pointer text-sm text-zinc-700">
                    <input type="radio" name="source" value={source} checked readOnly className="accent-orange-500" />
                    {source}
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Date</label>
              <input type="date" value={dateStr} onChange={e => setDateStr(e.target.value)} required className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Arrival Time</label>
              <input type="time" value={time} onChange={e => setTime(e.target.value)} required className={inputCls} />
            </div>
          </div>

          {/* Extra fields matching ADDRez */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Seating</label>
              <div className="flex gap-1">
                <button type="button" onClick={() => setSeatingType('Seated')}
                  className={cn('flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-all',
                    seatingType === 'Seated' ? 'bg-orange-500 text-white border-orange-500 shadow-sm' : 'bg-white text-zinc-600 border-zinc-200 hover:border-orange-300')}>
                  Seated
                </button>
                <button type="button" onClick={() => setSeatingType('Standing')}
                  className={cn('flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-all',
                    seatingType === 'Standing' ? 'bg-violet-500 text-white border-violet-500 shadow-sm' : 'bg-white text-zinc-600 border-zinc-200 hover:border-violet-300')}>
                  Standing
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Duration (min)</label>
              <input type="number" min={15} step={15} value={durationMinutes} onChange={e => setDurationMinutes(Number(e.target.value))} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Deposit</label>
              <input type="number" min={0} step={0.01} value={depositAmount} onChange={e => setDepositAmount(e.target.value)} placeholder="0.00" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Room No.</label>
              <input value={roomNo} onChange={e => setRoomNo(e.target.value)} placeholder="Optional" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Membership No.</label>
              <input value={membershipNo} onChange={e => setMembershipNo(e.target.value)} placeholder="Optional" className={inputCls} />
            </div>
          </div>
        </div>

        {/* Table Assignment */}
        {availableTables.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-2">Assign Tables {preselectedTable ? '' : '(optional)'}</label>
            <div className="flex flex-col gap-3">
              {(floors ?? []).map(f => {
                const fTables = availableTables.filter(t => t.floorId === f.id);
                if (fTables.length === 0) return null;
                return (
                  <div key={f.id}>
                    <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">{f.name}</div>
                    <div className="flex flex-wrap gap-2">
                      {fTables.map(t => (
                        <button key={t.id} type="button" onClick={() => toggleTable(t.id)}
                          onMouseEnter={() => onHoverTable?.(t.id)}
                          onMouseLeave={() => onHoverTable?.(null)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                            selectedTableIds.includes(t.id)
                              ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                              : 'bg-white text-zinc-600 border-zinc-200 hover:border-orange-300',
                          )}>
                          {t.tableNumber} ({t.capacity})
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {availableTables.some(t => !t.floorId) && (
                  <div key="no-floor">
                    <div className="flex flex-wrap gap-2">
                      {availableTables.filter(t => !t.floorId).map(t => (
                        <button key={t.id} type="button" onClick={() => toggleTable(t.id)}
                          onMouseEnter={() => onHoverTable?.(t.id)}
                          onMouseLeave={() => onHoverTable?.(null)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                            selectedTableIds.includes(t.id)
                              ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                              : 'bg-white text-zinc-600 border-zinc-200 hover:border-orange-300',
                          )}>
                          {t.tableNumber} ({t.capacity})
                        </button>
                      ))}
                    </div>
                  </div>
              )}
            </div>
          </div>
        )}

        {/* Tags */}
        {reservationTags && reservationTags.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-2 flex items-center gap-1.5"><Tag size={12} /> Reservation Tags <span className="text-[10px] text-gray-400 font-normal ml-2">Select applicable</span></label>
            <div className="flex flex-wrap gap-2 p-3 bg-zinc-50/50 border border-zinc-100 rounded-xl">
              {reservationTags.map(t => (
                <button key={t.id} type="button" onClick={() => setSelectedTagIds(prev => prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id])}
                  className={cn(
                    'px-3 py-1 rounded-full text-[11px] font-medium border transition-all',
                    selectedTagIds.includes(t.id)
                      ? 'text-white border-transparent shadow-sm'
                      : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300',
                  )}
                  style={selectedTagIds.includes(t.id) ? { backgroundColor: t.color, borderColor: t.color } : {}}>
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Special Requests (Guest Facing)</label>
            <textarea value={specialRequests} onChange={e => setSpecialRequests(e.target.value)} rows={2}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-2 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none resize-none"
              placeholder="E.g., Birthday, window seat..." />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Internal Notes (Staff Only)</label>
            <textarea value={internalNotes} onChange={e => setInternalNotes(e.target.value)} rows={2}
              className="w-full rounded-xl border border-zinc-200 bg-amber-50/30 px-4 py-2 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none resize-none placeholder:text-amber-700/40"
              placeholder="Staff-only notes..." />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">
            Cancel
          </button>
          <button type="submit" disabled={createMutation.isPending}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {createMutation.isPending && <Loader2 size={16} className="animate-spin" />}
            {isWalkIn ? <><Footprints size={14} /> Seat Walk-in</> : 'Create Reservation'}
          </button>
        </div>
      </form>
    </SlidePanel>
  )
}

/* ═══════════════════════ MAP VIEW ═══════════════════════ */

const mapStatusColors: Record<string, string> = {
  Confirmed: '#3b82f6', Seated: '#10b981', Requested: '#f59e0b', Completed: '#6b7280',
}

function MapView({ outletId, date: _date, reservations, onStatusChange, onSelectReservation, onRequestCreate, hoveredTableId }: {
  outletId: string; date: string; reservations: Reservation[];
  onStatusChange: (id: string, status: string, attendedMale?: number, attendedFemale?: number, attendedChildren?: number) => void; onSelectReservation: (id: string) => void
  onRequestCreate: (table?: import('@/types/models.ts').Table) => void; hoveredTableId?: string | null
}) {
  const { data: floors } = useFloors(outletId)
  const [activeFloorIdx, setActiveFloorIdx] = useState(0)
  const activeFloor = floors?.[activeFloorIdx] ?? null
  const { data: allTables } = useTables(outletId)
  const { data: landmarks } = useLandmarks(activeFloor?.id ?? null)
  const { data: reservationTagDefs } = useTagDefinitions('Reservation')
  const [searchPanel, setSearchPanel] = useState('')
  const [hoveredResId, setHoveredResId] = useState<string | null>(null)
  const [checkInResId, setCheckInResId] = useState<string | null>(null)
  const [checkInVals, setCheckInVals] = useState({ male: 0, female: 0, child: 0 })
  
  const tagMap = (reservationTagDefs ?? []).reduce<Record<string, TagDef>>((acc, t) => { acc[t.id] = t; return acc; }, {})

  // auto-fit scaling
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerW, setContainerW] = useState(700)
  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(entries => { for (const e of entries) setContainerW(e.contentRect.width) })
    setContainerW(containerRef.current.clientWidth)
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const canvasW = activeFloor?.canvasWidth ?? 800
  const canvasH = activeFloor?.canvasHeight ?? 600
  const maxH = Math.max(300, window.innerHeight - 300)
  const scale = Math.min(containerW / canvasW, maxH / canvasH, 1)

  const floorTables = (allTables ?? []).filter(t => t.floorId === activeFloor?.id)

  // Switch floor based on hoveredTableId
  useEffect(() => {
    if (hoveredTableId && allTables && floors) {
      const table = allTables.find(t => t.id === hoveredTableId)
      if (table && table.floorId) {
        const floorIdx = floors.findIndex(f => f.id === table.floorId)
        if (floorIdx !== -1 && floorIdx !== activeFloorIdx) {
          setActiveFloorIdx(floorIdx)
        }
      }
    }
  }, [hoveredTableId, allTables, floors, activeFloorIdx])

  // Match tables to current reservations by tableIds
  const tableReservationMap = new Map<string, Reservation>()
  const activeTableStatuses = new Set(['Requested', 'Confirmed', 'Seated'])
  reservations.forEach(r => {
    if (!activeTableStatuses.has(r.status)) return
    if (r.tableIds) r.tableIds.forEach(tid => { if (!tableReservationMap.has(tid)) tableReservationMap.set(tid, r) })
  })

  const handleTableClick = (table: import('@/types/models.ts').Table) => {
    const existing = tableReservationMap.get(table.id)
    if (existing) {
      onSelectReservation(existing.id)
      return
    }
    onRequestCreate(table)
  }

  const getTableStyle = (table: import('@/types/models.ts').Table) => {
    const res = tableReservationMap.get(table.id)
    const sc = res ? (mapStatusColors[res.status] || '#6b7280') : '#d1d5db'
    const isRound = table.shape === 'Round' || table.shape === 'Oval'
    const isHovered = hoveredTableId === table.id || (hoveredResId && res?.id === hoveredResId)

    return {
      position: 'absolute' as const, left: `${table.posX}px`, top: `${table.posY}px`,
      width: '70px', height: '70px',
      transform: `rotate(${table.rotation}deg) ${isHovered ? 'scale(1.15)' : 'scale(1)'}`,
      borderRadius: isRound ? '50%' : '10px',
      border: `3px solid ${isHovered ? '#f97316' : sc}`,
      backgroundColor: res ? sc + '18' : (isHovered ? '#fff7ed' : '#fff'),
      boxShadow: isHovered ? '0 0 0 4px rgba(249, 115, 22, 0.4), 0 10px 15px -3px rgba(0, 0, 0, 0.2)' : (res ? `0 0 0 1px ${sc}30` : '0 1px 3px rgba(0,0,0,0.08)'),
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column' as const, transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      zIndex: isHovered ? 50 : (res ? 10 : 1),
    }
  }

  const filteredReservations = searchPanel
    ? reservations.filter(r => r.guestName?.toLowerCase().includes(searchPanel.toLowerCase()) || r.guestPhone?.includes(searchPanel))
    : reservations

  return (
    <div className="flex gap-4" style={{ minHeight: 500 }}>
      {/* ── Left: Floor Plan Canvas ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floor tabs */}
        {floors && floors.length > 1 && (
          <div className="flex gap-2 mb-3">
            {floors.map((f, i) => (
              <button key={f.id} onClick={() => setActiveFloorIdx(i)}
                className={cn('px-3.5 py-1.5 rounded-lg text-xs font-medium transition border',
                  activeFloorIdx === i ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-500 border-gray-200 hover:border-orange-300')}>
                {f.name}
              </button>
            ))}
          </div>
        )}

        {activeFloor ? (
          <div ref={containerRef} className="rounded-xl border border-gray-200 bg-gray-50 overflow-hidden relative">
            <div style={{ width: canvasW * scale, height: canvasH * scale, overflow: 'hidden' }}>
              <div className="relative" style={{ width: canvasW, height: canvasH, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                {/* Landmarks */}
                {(landmarks ?? []).map(lm => (
                  <div key={lm.id} className="absolute flex items-center justify-center pointer-events-none"
                    style={{
                      left: lm.posX, top: lm.posY, width: lm.width, height: lm.height,
                      transform: `rotate(${lm.rotation}deg)`,
                      border: '2px solid #94a3b870', borderRadius: 6, backgroundColor: lm.color ? lm.color + '25' : '#94a3b815',
                    }}>
                    <span className="text-[10px] font-semibold text-gray-500">{lm.label ?? lm.type}</span>
                  </div>
                ))}
                {/* Tables */}
                {floorTables.map(table => {
                  const res = tableReservationMap.get(table.id)
                  return (
                    <div key={table.id} style={getTableStyle(table)}
                      title={`${table.tableNumber} (${table.minCapacity}-${table.capacity})${res ? '\n' + (res.guestName ?? 'Reserved') + ' · ' + res.status : '\nClick to reserve'}`}
                      onClick={() => handleTableClick(table)}>
                      <span className="text-xs font-bold leading-tight" style={{ color: res ? mapStatusColors[res.status] || '#6b7280' : '#374151' }}>{table.tableNumber}</span>
                      <span className="text-[10px] leading-tight text-gray-400">{table.capacity}</span>
                      {res && <span className="text-[8px] leading-tight mt-0.5 truncate max-w-[60px]" style={{ color: mapStatusColors[res.status] }}>{res.guestName ?? 'Reserved'}</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-gray-50 flex-1 flex items-center justify-center py-20">
            <div className="text-center">
              <LayoutGrid size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-500">No floor plans configured.</p>
            </div>
          </div>
        )}

        {/* FOH-inspired Live Stats Bar */}
        <div className="grid grid-cols-4 divide-x divide-gray-200 border-t border-gray-200 bg-white rounded-b-xl py-3 mt-1 shadow-sm">
          <div className="text-center px-2">
            <p className="text-xl font-semibold text-gray-800">{reservations.length}</p>
            <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">Total Res</p>
          </div>
          <div className="text-center px-2">
            <p className="text-xl font-semibold text-emerald-600">
              {reservations.filter(r => r.status === 'Seated' || r.status === 'Completed').reduce((sum, r) => sum + r.partySize, 0)}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">Total Seated</p>
          </div>
          <div className="text-center px-2">
            <p className="text-xl font-semibold text-blue-600">
              {new Set(reservations.filter(r => ['Requested', 'Confirmed', 'Seated'].includes(r.status)).flatMap(r => r.tableIds ?? [])).size} / {allTables?.filter(t => t.isActive).length || 0}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">Tables Reserved</p>
          </div>
          <div className="text-center px-2">
            <p className="text-xl font-semibold text-orange-500">
              {reservations.filter(r => r.status === 'Confirmed' || r.status === 'Requested').reduce((sum, r) => sum + r.partySize, 0)}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">Yet To Arrive</p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex gap-4 mt-4 justify-center">
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-gray-400"><div className="w-3 h-3 rounded shadow-sm border border-gray-200 bg-white" /> Available</div>
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-blue-600"><div className="w-3 h-3 rounded shadow-sm border border-blue-200 bg-blue-50" /> Confirmed</div>
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-600"><div className="w-3 h-3 rounded shadow-sm border border-emerald-200 bg-emerald-50" /> Seated</div>
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-amber-600"><div className="w-3 h-3 rounded shadow-sm border border-amber-200 bg-amber-50" /> Pending</div>
        </div>
      </div>

      {/* ── Right: Reservation List ── */}
      <div className="shrink-0 flex flex-col" style={{ width: 360 }}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Reservations</h3>
            <p className="text-[10px] text-gray-400">{reservations.length} total for this date</p>
          </div>
          <button onClick={() => onRequestCreate()}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-orange-500 text-white hover:bg-orange-600 shadow-sm transition" title="New Reservation">
            <Plus size={16} />
          </button>
        </div>
        <input value={searchPanel} onChange={e => setSearchPanel(e.target.value)} placeholder="Search name / phone..."
          className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs mb-3 focus:border-cyan-400 focus:outline-none placeholder:text-gray-400" />
        
        <div className="flex-1 overflow-y-auto space-y-2 pr-1" style={{ maxHeight: 'calc(100vh - 280px)' }}>
          {filteredReservations.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">No reservations</p>
          ) : filteredReservations.map(r => {
            const sc = mapStatusColors[r.status] || '#6b7280'
            const tableNums = r.tableIds?.length ? r.tableIds.map(tid => allTables?.find(t => t.id === tid)?.tableNumber).filter(Boolean).join(',') : '-'
            
            return (
              <div key={r.id} onClick={() => onSelectReservation(r.id)}
                onMouseEnter={() => setHoveredResId(r.id)}
                onMouseLeave={() => setHoveredResId(null)}
                className="w-full text-left rounded shadow-sm border-l-[3px] bg-[#e4e4e780] pr-2 py-2 border-r border-t border-b border-r-gray-200 border-t-gray-200 border-b-gray-200 transition group cursor-pointer relative"
                style={{ borderLeftColor: sc }}>
                
                <div className="flex px-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[15px] font-bold text-gray-800 truncate">{r.guestName ?? 'Walk-in'}</p>
                      <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: sc }} title={r.status} />
                    </div>
                    <p className="text-[10px] text-gray-500 font-medium">{r.guestPhone ?? 'No Phone Provided'}</p>
                    <div className="flex items-center gap-1.5 mt-1.5 opacity-50">
                      <div className="w-4 h-4 rounded-full border border-gray-400" />
                      <div className="w-4 h-4 rounded-full flex items-center justify-center border border-gray-400"><span className="text-[8px]">★</span></div>
                      <div className="w-4 h-4 rounded-full flex items-center justify-center border border-gray-400"><span className="text-[8px]">$</span></div>
                      <div className="w-4 h-4 rounded-full flex items-center justify-center border border-gray-400"><span className="text-[8px]">?</span></div>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-2 justify-between">
                    <div className="flex gap-1.5">
                      <button className="text-gray-400 hover:text-gray-600 bg-gray-200 hover:bg-gray-300 w-5 h-5 flex items-center justify-center rounded transition">
                        <span className="mb-1 leading-none">-</span>
                      </button>
                      <button className="text-gray-400 hover:text-gray-600"><MoreVertical size={14} /></button>
                    </div>
                    <p className="text-[10px] font-bold text-gray-700">{r.source === 'WalkIn' ? 'Walk-in' : r.source}</p>
                  </div>
                </div>
                
                {/* Columns */}
                <div className="grid grid-cols-4 gap-1 px-2 mb-2">
                  <div className="text-center">
                    <p className="text-[9px] text-gray-500 mb-0.5">Table</p>
                    <p className="text-[13px] font-bold text-gray-800 truncate">{tableNums}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] text-gray-500 mb-0.5">Covers</p>
                    <p className="text-[13px] font-bold text-gray-800">{r.partySize.toString().padStart(2, '0')}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] text-gray-500 mb-0.5">Attended (M/F)</p>
                    <p className="text-[13px] font-bold text-gray-800 tracking-tight">{(r.attendedMale + r.attendedFemale + r.attendedChildren).toString().padStart(2, '0')} <span className="text-[9px] font-medium text-gray-500 tracking-normal">({r.attendedMale}/{r.attendedFemale})</span></p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] text-gray-500 mb-0.5">Arrival</p>
                    <p className="text-[13px] font-bold text-gray-800">{new Date(r.reservationStart).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                  </div>
                </div>

                <div className="px-2 pb-0.5 flex justify-between items-center">
                  <div className="flex gap-1.5 flex-wrap">
                    {(r.tagIds ?? []).map(tid => {
                      const tag = tagMap[tid];
                      if (!tag) return null;
                      return <span key={tid} className="text-[9px] font-semibold px-2 py-0.5 rounded-full border" style={{ backgroundColor: tag.color + '20', color: tag.color, borderColor: tag.color + '40' }}>{tag.name}</span>;
                    })}
                    {(!r.tagIds || r.tagIds.length === 0) && <span className="text-[9px] text-gray-400 italic">No tags</span>}
                  </div>
                  <button onClick={e => { e.stopPropagation(); onSelectReservation(r.id) }} className="text-orange-500 hover:text-orange-600"><Edit2 size={12} /></button>
                </div>
                
                {/* Quick actions popup on hover */}
                <div className="absolute top-1/2 left-4 -translate-y-1/2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition duration-200 bg-white/95 p-1.5 rounded-xl shadow-lg border border-gray-100 backdrop-blur-sm z-10">
                   {r.status === 'Requested' && (
                     <>
                      <button onClick={e => { e.stopPropagation(); onStatusChange(r.id, 'Confirmed') }} className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded hover:bg-emerald-100 transition">Confirm</button>
                      <button onClick={e => { e.stopPropagation(); onStatusChange(r.id, 'NoShow') }} className="text-[10px] font-medium text-rose-600 bg-rose-50 px-2 py-1 rounded hover:bg-rose-100 transition">No Show</button>
                      <button onClick={e => { e.stopPropagation(); onStatusChange(r.id, 'Cancelled') }} className="text-[10px] font-medium text-red-600 bg-red-50 px-2 py-1 rounded hover:bg-red-100 transition">Cancel</button>
                     </>
                   )}
                   {r.status === 'Confirmed' && (
                     <>
                      <button onClick={e => { e.stopPropagation(); setCheckInResId(r.id); setCheckInVals({ male: r.partySize, female: 0, child: 0 }) }} className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded hover:bg-emerald-100 transition">Check In</button>
                      <button onClick={e => { e.stopPropagation(); onStatusChange(r.id, 'NoShow') }} className="text-[10px] font-medium text-rose-600 bg-rose-50 px-2 py-1 rounded hover:bg-rose-100 transition">No Show</button>
                      <button onClick={e => { e.stopPropagation(); onStatusChange(r.id, 'Cancelled') }} className="text-[10px] font-medium text-red-600 bg-red-50 px-2 py-1 rounded hover:bg-red-100 transition">Cancel</button>
                     </>
                   )}
                   {r.status === 'Seated' && (
                     <>
                      <button onClick={e => { e.stopPropagation(); onStatusChange(r.id, 'Completed') }} className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded hover:bg-emerald-100 transition">Checkout</button>
                     </>
                   )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Inline Check-In Request Modal */}
      {checkInResId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-[320px] p-5 border border-zinc-100 overflow-hidden transform transition-all relative animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-sm font-bold text-gray-900 mb-4 pb-3 border-b border-gray-100"><UserCheck size={16} className="inline mr-2 text-orange-500"/>Check In Attendees</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-600">Male</label>
                <input type="number" min={0} value={checkInVals.male} onChange={e => setCheckInVals(p => ({ ...p, male: Number(e.target.value) }))} className="w-16 h-8 text-center text-sm border border-zinc-200 rounded-lg focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-600">Female</label>
                <input type="number" min={0} value={checkInVals.female} onChange={e => setCheckInVals(p => ({ ...p, female: Number(e.target.value) }))} className="w-16 h-8 text-center text-sm border border-zinc-200 rounded-lg focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-600">Children</label>
                <input type="number" min={0} value={checkInVals.child} onChange={e => setCheckInVals(p => ({ ...p, child: Number(e.target.value) }))} className="w-16 h-8 text-center text-sm border border-zinc-200 rounded-lg focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
              </div>
            </div>
            
            <div className="flex justify-end gap-2 mt-6">
              <button 
                onClick={() => setCheckInResId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100 transition-colors border border-transparent">
                Cancel
              </button>
              <button
                onClick={() => {
                  onStatusChange(checkInResId, 'Seated', checkInVals.male, checkInVals.female, checkInVals.child);
                  setCheckInResId(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 shadow-md shadow-orange-500/20 transition-all border border-transparent">
                Confirm Check-in
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CalendarView({ date, reservations, onDateChange, onSelectReservation }: { date: string; reservations: Reservation[]; onDateChange: (d: string) => void; onSelectReservation: (id: string) => void }) {
  const current = new Date(date + 'T00:00:00')
  const year = current.getFullYear()
  const month = current.getMonth()

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const days: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let d = 1; d <= daysInMonth; d++) days.push(d)

  const selectedDay = current.getDate()
  const todayStr = new Date().toISOString().split('T')[0]

  // Group reservations by hour for the side panel
  const byHour: Record<string, Reservation[]> = {}
  reservations.forEach(r => {
    const h = new Date(r.reservationStart).toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo' })
    if (!byHour[h]) byHour[h] = []
    byHour[h].push(r)
  })
  const sortedHours = Object.keys(byHour).sort()

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Calendar grid */}
      <div className="lg:col-span-2 rounded-xl bg-white border border-gray-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => { const d = new Date(year, month - 1, 1); onDateChange(d.toISOString().split('T')[0]) }} className="p-1.5 rounded-lg hover:bg-gray-100 transition text-gray-500"><ChevronLeft size={16} /></button>
          <h3 className="text-sm font-semibold text-gray-900">{current.toLocaleDateString('en-EG', { month: 'long', year: 'numeric' })}</h3>
          <button onClick={() => { const d = new Date(year, month + 1, 1); onDateChange(d.toISOString().split('T')[0]) }} className="p-1.5 rounded-lg hover:bg-gray-100 transition text-gray-500"><ChevronRight size={16} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-1">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="text-center text-[10px] font-medium text-gray-400 py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, i) => {
            if (day === null) return <div key={`e${i}`} />
            const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const isSelected = day === selectedDay
            const isToday = dayStr === todayStr
            return (
              <button key={day} onClick={() => onDateChange(dayStr)}
                className={cn(
                  'h-10 rounded-lg text-sm font-medium transition relative',
                  isSelected ? 'bg-orange-500 text-white shadow-sm' : isToday ? 'bg-orange-50 text-orange-700 font-bold' : 'text-gray-700 hover:bg-gray-100',
                )}>
                {day}
              </button>
            )
          })}
        </div>
      </div>

      {/* Day detail panel */}
      <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-4">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">
          {current.toLocaleDateString('en-EG', { weekday: 'long', day: 'numeric', month: 'short' })}
          <span className="ml-2 text-xs font-normal text-gray-400">{reservations.length} reservations</span>
        </h3>
        {reservations.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-8">No reservations</p>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {sortedHours.map(hour => (
              <div key={hour}>
                <p className="text-[10px] font-semibold text-gray-400 uppercase mb-1">{hour}</p>
                {byHour[hour].map(r => (
                  <button key={r.id} onClick={() => onSelectReservation(r.id)}
                    className="w-full text-left flex items-center gap-2 rounded-lg bg-gray-50 hover:bg-gray-100 px-3 py-2 mb-1 transition">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900 truncate">{r.guestName ?? 'Walk-in'}</p>
                      <p className="text-[10px] text-gray-400">×{r.partySize} · {r.source}</p>
                    </div>
                    <span className={cn('rounded-full px-1.5 py-0.5 text-[9px] font-medium shrink-0', statusColors[r.status] ?? 'bg-gray-100 text-gray-600')}>{r.status}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function TimelineView({ reservations, onStatusChange }: { reservations: Reservation[]; onStatusChange: (id: string, status: string) => void }) {
  // Build time slots from 10:00 to 23:00
  const hours: string[] = []
  for (let h = 10; h <= 23; h++) {
    hours.push(`${h.toString().padStart(2, '0')}:00`)
  }

  // Group reservations by hour
  const getHour = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo' }).slice(0, 2) + ':00'
  }

  const grouped: Record<string, Reservation[]> = {}
  hours.forEach(h => { grouped[h] = [] })
  reservations.forEach(r => {
    const h = getHour(r.reservationStart)
    if (grouped[h]) grouped[h].push(r)
    else {
      // Find closest hour
      const hour = hours.find(hr => hr <= h) ?? hours[0]
      if (grouped[hour]) grouped[hour].push(r)
    }
  })

  return (
    <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          {hours.map(hour => {
            const items = grouped[hour] ?? []
            const totalCovers = items.reduce((s, r) => s + r.partySize, 0)
            return (
              <div key={hour} className="flex border-b border-gray-100 last:border-0">
                {/* Time label */}
                <div className="w-20 shrink-0 py-3 px-4 border-r border-gray-100 bg-gray-50/50">
                  <p className="text-sm font-semibold text-gray-700">{hour}</p>
                  {items.length > 0 && (
                    <p className="text-[10px] text-gray-400 mt-0.5">{items.length} res · {totalCovers} pax</p>
                  )}
                </div>
                {/* Reservation blocks */}
                <div className="flex-1 py-2 px-3 flex flex-wrap gap-2 min-h-[48px]">
                  {items.map(r => (
                    <div key={r.id}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-3 py-1.5 border text-xs cursor-default',
                        statusColors[r.status]?.replace('text-', 'border-').replace('bg-', 'bg-') ?? 'bg-gray-50 border-gray-200',
                        statusColors[r.status] ?? 'text-gray-600',
                      )}>
                      <span className="font-medium">{r.guestName ?? 'Walk-in'}</span>
                      <span className="text-[10px] opacity-70">×{r.partySize}</span>
                      <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-medium', statusColors[r.status] ?? 'bg-gray-100 text-gray-600')}>
                        {r.status}
                      </span>
                      {r.status === 'Confirmed' && (
                        <button onClick={() => onStatusChange(r.id, 'Seated')}
                          className="ml-1 text-[10px] font-medium text-orange-600 hover:text-orange-700 underline">
                          Check In
                        </button>
                      )}
                      {r.status === 'Seated' && (
                        <button onClick={() => onStatusChange(r.id, 'Completed')}
                          className="ml-1 text-[10px] font-medium text-emerald-700 hover:text-emerald-800 underline">
                          Checkout
                        </button>
                      )}
                      {(r.status === 'Requested' || r.status === 'Confirmed' || r.status === 'Seated') && (
                        <button onClick={() => onStatusChange(r.id, 'Cancelled')}
                          className="ml-1 text-[10px] font-medium text-red-600 hover:text-red-700 underline">
                          Cancel
                        </button>
                      )}
                      {r.status === 'Cancelled' && (
                        <button onClick={() => onStatusChange(r.id, 'Confirmed')}
                          className="ml-1 text-[10px] font-medium text-amber-700 hover:text-amber-800 underline">
                          Undo Cancel
                        </button>
                      )}
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="flex items-center">
                      <span className="text-xs text-gray-300">—</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ReservationDetailModal({ reservationId, outletId, onClose, onStatusChange }: { reservationId: string; outletId: string; onClose: () => void; onStatusChange: (id: string, status: string) => void }) {
  const { data: detail, isLoading } = useReservationDetail(reservationId)
  const updateMut = useUpdateReservation()
  const assignMut = useAssignTable()
  const { data: tablesData } = useTables(outletId)
  const { data: resTagDefs } = useTagDefinitions('Reservation')
  const [tab, setTab] = useState<'details' | 'edit' | 'tables' | 'history'>('details')
  
  const tagMap = (resTagDefs ?? []).reduce<Record<string, TagDef>>((acc, t) => { acc[t.id] = t; return acc; }, {})

  // Edit state
  const [editPartySize, setEditPartySize] = useState(0)
  const [editDate, setEditDate] = useState('')
  const [editTime, setEditTime] = useState('')
  const [editSource, setEditSource] = useState('')
  const [editRequests, setEditRequests] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editTableIds, setEditTableIds] = useState<string[]>([])
  const [editTagIds, setEditTagIds] = useState<string[]>([])
  const [editInited, setEditInited] = useState(false)

  if (detail && !editInited) {
    setEditPartySize(detail.partySize)
    const start = new Date(detail.reservationStart)
    setEditDate(start.toISOString().split('T')[0])
    setEditTime(start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo' }))
    setEditSource(detail.source)
    setEditRequests(detail.specialRequests ?? '')
    setEditNotes(detail.internalNotes ?? '')
    setEditTableIds(detail.tableIds.map(String))
    setEditTagIds(detail.tagIds || [])
    setEditInited(true)
  }

  const handleSaveEdit = () => {
    const reservationStart = new Date(`${editDate}T${editTime}:00`).toISOString()
    updateMut.mutate({ id: reservationId, data: { partySize: editPartySize, reservationStart, source: editSource, specialRequests: editRequests, internalNotes: editNotes, tagIds: editTagIds } }, { onSuccess: () => setTab('details') })
  }

  const handleSaveTables = () => {
    assignMut.mutate({ id: reservationId, tableIds: editTableIds }, { onSuccess: () => setTab('details') })
  }

  const toggleTable = (id: string) => setEditTableIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const availableTables = (tablesData ?? []).filter(t => t.isActive)
  const inputCls = 'w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none'

  const tabCls = (t: string) => cn('px-3 py-1.5 rounded-lg text-xs font-medium transition', tab === t ? 'bg-orange-100 text-orange-700' : 'text-gray-500 hover:bg-gray-100')

  return (
    <Modal isOpen onClose={onClose} title="Reservation Details" size="lg">
      {isLoading || !detail ? (
        <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
      ) : (
        <div className="space-y-4">
          {/* Top summary card */}
          <div className="flex items-start justify-between bg-gray-50 rounded-xl p-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="text-lg font-semibold text-gray-900">{detail.guestName ?? 'Walk-in'}</p>
                {detail.guestVipStatus && detail.guestVipStatus !== 'None' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full"><Star size={8} />{detail.guestVipStatus}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                {detail.guestPhone && <span>{detail.guestPhone}</span>}
                {detail.guestEmail && <span>{detail.guestEmail}</span>}
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium', statusColors[detail.status] ?? 'bg-gray-100 text-gray-600')}>{detail.status}</span>
              <p className="text-[10px] text-gray-400 mt-1 font-mono">{detail.confirmationCode}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-gray-100 pb-2">
            <button onClick={() => setTab('details')} className={tabCls('details')}>Details</button>
            <button onClick={() => setTab('edit')} className={tabCls('edit')}><Pencil size={11} className="inline mr-1" />Edit</button>
            <button onClick={() => setTab('tables')} className={tabCls('tables')}>Tables</button>
            <button onClick={() => setTab('history')} className={tabCls('history')}><History size={11} className="inline mr-1" />History</button>
          </div>

          {/* Details Tab */}
          {tab === 'details' && (
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Date & Time</p><p className="text-sm font-medium text-gray-900">{formatDate(detail.reservationStart)} · {formatTime(detail.reservationStart)} – {formatTime(detail.reservationEnd)}</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Party Size</p><p className="text-sm font-medium text-gray-900">{detail.partySize} guests</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Attended</p><p className="text-sm font-medium text-gray-900">{(detail.attendedMale || 0) + (detail.attendedFemale || 0) + (detail.attendedChildren || 0)} <span className="text-[10px] text-gray-500 font-normal">({detail.attendedMale || 0}M / {detail.attendedFemale || 0}F / {detail.attendedChildren || 0}C)</span></p></div>
              <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Source</p><p className="text-sm text-gray-700">{detail.source}</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Type</p><p className="text-sm text-gray-700">{detail.type ?? 'DineIn'}</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Tables</p><p className="text-sm text-gray-700">{detail.tables.length > 0 ? detail.tables.map(t => t.tableNumber).join(', ') : '—'}</p></div>
              
              <div className="col-span-2">
                <p className="text-[10px] text-gray-400 uppercase mb-1">Tags</p>
                <div className="flex gap-1.5 flex-wrap">
                  {(detail.tagIds ?? []).length > 0 ? (
                    detail.tagIds.map(tid => {
                      const tag = tagMap[tid];
                      if (!tag) return null;
                      return <span key={tid} className="text-[10px] font-semibold px-2 py-0.5 rounded-full border" style={{ backgroundColor: tag.color + '20', color: tag.color, borderColor: tag.color + '40' }}>{tag.name}</span>;
                    })
                  ) : <span className="text-sm text-gray-400 italic">No tags</span>}
                </div>
              </div>

              {detail.specialRequests && <div className="col-span-2"><p className="text-[10px] text-gray-400 uppercase mb-0.5">Special Requests</p><p className="text-sm text-gray-700">{detail.specialRequests}</p></div>}
              {detail.internalNotes && <div className="col-span-2"><p className="text-[10px] text-gray-400 uppercase mb-0.5">Internal Notes</p><p className="text-sm text-gray-700">{detail.internalNotes}</p></div>}

              {/* Action buttons */}
              <div className="col-span-2 flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                {detail.status === 'Requested' && <button onClick={() => { onStatusChange(reservationId, 'Confirmed'); onClose() }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition"><Check size={12} className="inline mr-1" />Confirm</button>}
                {detail.status === 'Confirmed' && <button onClick={() => { onStatusChange(reservationId, 'Seated'); onClose() }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition"><UserCheck size={12} className="inline mr-1" />Check In</button>}
                {detail.status === 'Seated' && <button onClick={() => { onStatusChange(reservationId, 'Completed'); onClose() }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-500 text-white hover:bg-stone-600 transition"><Check size={12} className="inline mr-1" />Checkout</button>}
                {(detail.status === 'Requested' || detail.status === 'Confirmed' || detail.status === 'Seated') && <button onClick={() => { onStatusChange(reservationId, 'Cancelled'); onClose() }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 transition"><X size={12} className="inline mr-1" />Cancel</button>}
                {detail.status === 'Cancelled' && <button onClick={() => { onStatusChange(reservationId, 'Confirmed'); onClose() }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-100 text-amber-700 hover:bg-amber-200 transition"><Check size={12} className="inline mr-1" />Undo Cancel</button>}
              </div>
            </div>
          )}

          {/* Edit Tab */}
          {tab === 'edit' && (
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-3">
                <div><label className="block text-xs font-medium text-zinc-500 mb-1">Date</label><input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className={inputCls} /></div>
                <div><label className="block text-xs font-medium text-zinc-500 mb-1">Time</label><input type="time" value={editTime} onChange={e => setEditTime(e.target.value)} className={inputCls} /></div>
                <div><label className="block text-xs font-medium text-zinc-500 mb-1">Party Size</label><input type="number" min={1} max={50} value={editPartySize} onChange={e => setEditPartySize(Number(e.target.value))} className={inputCls} /></div>
                <div><label className="block text-xs font-medium text-zinc-500 mb-1">Source</label>
                  <select value={editSource} onChange={e => setEditSource(e.target.value)} className={inputCls}>
                    <option value="Phone">Phone</option><option value="WalkIn">Walk-in</option><option value="Online">Online</option><option value="Hostess">Hostess</option><option value="VIP">VIP</option><option value="ThirdParty">Third Party</option>
                  </select>
                </div>
              </div>
              
              {resTagDefs && resTagDefs.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-2">Reservation Tags</label>
                  <div className="flex flex-wrap gap-2 p-3 bg-zinc-50/50 border border-zinc-100 rounded-xl">
                    {resTagDefs.map(t => (
                      <button key={t.id} type="button" onClick={() => setEditTagIds(prev => prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id])}
                        className={cn(
                          'px-3 py-1 rounded-full text-[11px] font-medium border transition-all',
                          editTagIds.includes(t.id)
                            ? 'text-white border-transparent shadow-sm'
                            : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300',
                        )}
                        style={editTagIds.includes(t.id) ? { backgroundColor: t.color, borderColor: t.color } : {}}>
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div><label className="block text-xs font-medium text-zinc-500 mb-1">Special Requests</label><textarea value={editRequests} onChange={e => setEditRequests(e.target.value)} rows={2} className={inputCls + ' h-auto py-2'} /></div>
              <div><label className="block text-xs font-medium text-zinc-500 mb-1">Internal Notes</label><textarea value={editNotes} onChange={e => setEditNotes(e.target.value)} rows={2} className={inputCls + ' h-auto py-2'} /></div>
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setTab('details')} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
                <button onClick={handleSaveEdit} disabled={updateMut.isPending} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
                  {updateMut.isPending && <Loader2 size={14} className="animate-spin" />} Save Changes
                </button>
              </div>
            </div>
          )}

          {/* Tables Tab */}
          {tab === 'tables' && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">Select tables for this reservation. Current: {detail.tables.map(t => t.tableNumber).join(', ') || 'None'}</p>
              <div className="flex flex-wrap gap-2">
                {availableTables.map(t => (
                  <button key={t.id} onClick={() => toggleTable(t.id)}
                    className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                      editTableIds.includes(t.id) ? 'bg-orange-500 text-white border-orange-500 shadow-sm' : 'bg-white text-zinc-600 border-zinc-200 hover:border-orange-300')}>
                    {t.tableNumber} ({t.capacity})
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setTab('details')} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
                <button onClick={handleSaveTables} disabled={assignMut.isPending} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
                  {assignMut.isPending && <Loader2 size={14} className="animate-spin" />} Save Tables
                </button>
              </div>
            </div>
          )}

          {/* History Tab */}
          {tab === 'history' && (
            <div className="space-y-2">
              {detail.statusHistory.length === 0 ? (
                <p className="text-sm text-gray-400 py-4 text-center">No status changes recorded.</p>
              ) : (
                detail.statusHistory.map((log, i) => (
                  <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                    <div className="w-2 h-2 rounded-full bg-orange-400 shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-gray-700">
                        <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-medium', statusColors[log.fromStatus] ?? 'bg-gray-100 text-gray-600')}>{log.fromStatus}</span>
                        <span className="mx-1.5 text-gray-400">→</span>
                        <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-medium', statusColors[log.toStatus] ?? 'bg-gray-100 text-gray-600')}>{log.toStatus}</span>
                      </p>
                      {log.reason && <p className="text-xs text-gray-400 mt-0.5">{log.reason}</p>}
                    </div>
                    <p className="text-[10px] text-gray-400 shrink-0">{new Date(log.changedAt).toLocaleString('en-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

