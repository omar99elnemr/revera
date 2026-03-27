import { useState } from 'react'
import { Loader2, Check, X, Search, Eye, UserCheck, LogOut, Inbox } from 'lucide-react'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useReservations, useUpdateReservationStatus, useReservationDetail } from '@/hooks/useReservations.ts'
import { Modal } from '@/components/ui/Modal.tsx'
import { cn } from '@/lib/utils.ts'

const statusFilters = [
  { label: 'Pending', value: 'Requested' },
  { label: 'Confirmed', value: 'Confirmed' },
  { label: 'Cancelled', value: 'Cancelled' },
  { label: 'All', value: '' },
]

const statusColors: Record<string, { bg: string; text: string; border: string }> = {
  Requested: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Confirmed: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  CheckedIn: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  Seated: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Completed: { bg: 'bg-stone-50', text: 'text-stone-600', border: 'border-stone-200' },
  Cancelled: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  NoShow: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
}

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-EG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' })

export function RequestsPage() {
  const { selectedOutletId } = useOutletStore()
  const [statusFilter, setStatusFilter] = useState('Requested')
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data, isLoading, isFetching } = useReservations({
    outletId: selectedOutletId ?? '',
    status: statusFilter || undefined,
    search: searchQuery || undefined,
    date: dateFilter || undefined,
    source: 'Online',
    page: 1,
    pageSize: 200,
  })
  const updateStatus = useUpdateReservationStatus()

  const requests = data?.data ?? []

  const handleAction = (id: string, newStatus: string) => {
    updateStatus.mutate({ id, status: newStatus })
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <Inbox size={24} className="text-orange-500" /> Reservation Requests
          </h1>
          <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
            Online bookings from public pages
            {isFetching && <Loader2 size={13} className="animate-spin text-orange-400" />}
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full text-sm font-semibold bg-amber-50 text-amber-600 border border-amber-200">
          {requests.length} {statusFilter === 'Requested' ? 'pending' : statusFilter ? statusFilter.toLowerCase() : 'total'}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        {/* Status tabs */}
        <div className="flex rounded-xl bg-gray-100 p-0.5">
          {statusFilters.map(sf => (
            <button key={sf.value} onClick={() => setStatusFilter(sf.value)}
              className={cn('px-3.5 py-2 rounded-lg text-xs font-medium transition',
                statusFilter === sf.value ? 'bg-orange-500 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
              {sf.label}
            </button>
          ))}
        </div>
        {/* Date */}
        <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
          className="h-9 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none" />
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, code..."
            className="w-full h-9 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none" />
        </div>
        {(dateFilter || searchQuery) && (
          <button onClick={() => { setDateFilter(''); setSearchQuery('') }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-100 transition">
            Clear
          </button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm py-20 text-center">
          <Inbox size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm text-gray-500">{statusFilter === 'Requested' ? 'No pending requests — all caught up!' : 'No requests found'}</p>
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Time</th>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Guest</th>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Phone</th>
                  <th className="px-4 py-3 text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Pax</th>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Source</th>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Code</th>
                  <th className="px-4 py-3 text-right text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.map(r => {
                  const sc = statusColors[r.status] ?? statusColors.Requested
                  return (
                    <tr key={r.id} className="hover:bg-gray-50/50 transition cursor-pointer" onClick={() => setSelectedId(r.id)}>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">{formatDate(r.reservationStart)}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-gray-700">{formatTime(r.reservationStart)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-gray-900">{r.guestName ?? 'Unknown'}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500">{r.guestPhone ?? '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-semibold text-orange-600">{r.partySize}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{r.source}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={cn('text-xs font-semibold px-2.5 py-1 rounded-full border', sc.bg, sc.text, sc.border)}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-400">{r.confirmationCode}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {r.status === 'Requested' && (
                            <>
                              <button onClick={() => handleAction(r.id, 'Confirmed')} disabled={updateStatus.isPending}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition disabled:opacity-40" title="Approve">
                                <Check size={14} />
                              </button>
                              <button onClick={() => handleAction(r.id, 'Cancelled')} disabled={updateStatus.isPending}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 transition disabled:opacity-40" title="Reject">
                                <X size={14} />
                              </button>
                            </>
                          )}
                          {r.status === 'Confirmed' && (
                            <button onClick={() => handleAction(r.id, 'Seated')} disabled={updateStatus.isPending}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-violet-600 hover:bg-violet-50 transition disabled:opacity-40" title="Seat">
                              <UserCheck size={14} />
                            </button>
                          )}
                          <button onClick={() => setSelectedId(r.id)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 transition" title="View Details">
                            <Eye size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selectedId && (
        <RequestDetailModal
          reservationId={selectedId}
          onClose={() => setSelectedId(null)}
          onAction={handleAction}
          actionLoading={updateStatus.isPending}
        />
      )}
    </div>
  )
}

/* ═══════════════════════ REQUEST DETAIL MODAL ═══════════════════════ */

function RequestDetailModal({ reservationId, onClose, onAction, actionLoading }: {
  reservationId: string; onClose: () => void; onAction: (id: string, status: string) => void; actionLoading: boolean
}) {
  const { data: detail, isLoading } = useReservationDetail(reservationId)

  if (isLoading || !detail) {
    return (
      <Modal isOpen onClose={onClose} title="Reservation Details" size="md">
        <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
      </Modal>
    )
  }

  const sc = statusColors[detail.status] ?? statusColors.Requested

  return (
    <Modal isOpen onClose={onClose} title="Reservation Request" size="md">
      <div className="space-y-5">
        {/* Guest Info */}
        <div>
          <h4 className="text-[10px] font-semibold text-orange-500 uppercase tracking-wider mb-2">Guest Information</h4>
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-[10px] text-gray-400">Name</p><p className="text-sm font-medium text-gray-900">{detail.guestName ?? '—'}</p></div>
            <div><p className="text-[10px] text-gray-400">Phone</p><p className="text-sm text-gray-700">{detail.guestPhone ?? '—'}</p></div>
            <div><p className="text-[10px] text-gray-400">Email</p><p className="text-sm text-gray-700">{detail.guestEmail ?? '—'}</p></div>
            <div><p className="text-[10px] text-gray-400">Party Size</p><p className="text-sm font-semibold text-orange-600">{detail.partySize}</p></div>
          </div>
        </div>

        {/* Reservation Info */}
        <div>
          <h4 className="text-[10px] font-semibold text-orange-500 uppercase tracking-wider mb-2">Reservation Info</h4>
          <div className="grid grid-cols-2 gap-3">
            <div><p className="text-[10px] text-gray-400">Date</p><p className="text-sm font-medium text-gray-900">{formatDate(detail.reservationStart)}</p></div>
            <div><p className="text-[10px] text-gray-400">Time</p><p className="text-sm font-medium text-gray-900">{formatTime(detail.reservationStart)} – {formatTime(detail.reservationEnd)}</p></div>
            <div><p className="text-[10px] text-gray-400">Source</p><p className="text-sm text-gray-700">{detail.source}</p></div>
            <div><p className="text-[10px] text-gray-400">Type</p><p className="text-sm text-gray-700">{detail.type ?? 'DineIn'}</p></div>
            <div><p className="text-[10px] text-gray-400">Tables</p><p className="text-sm text-gray-700">{detail.tables.length > 0 ? detail.tables.map(t => t.tableNumber).join(', ') : 'Not assigned'}</p></div>
            <div><p className="text-[10px] text-gray-400">Code</p><p className="text-sm font-mono text-gray-500">{detail.confirmationCode}</p></div>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-3">
          <span className={cn('px-3 py-1 rounded-full text-xs font-semibold border', sc.bg, sc.text, sc.border)}>{detail.status}</span>
          <span className="text-[10px] text-gray-400">Created {formatDate(detail.reservationStart)}</span>
        </div>

        {/* Notes */}
        {detail.specialRequests && (
          <div>
            <h4 className="text-[10px] font-semibold text-orange-500 uppercase tracking-wider mb-1">Special Requests</h4>
            <p className="text-sm text-gray-600 bg-amber-50 rounded-lg px-3 py-2">{detail.specialRequests}</p>
          </div>
        )}
        {detail.internalNotes && (
          <div>
            <h4 className="text-[10px] font-semibold text-orange-500 uppercase tracking-wider mb-1">Internal Notes</h4>
            <p className="text-sm text-gray-600">{detail.internalNotes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
          {detail.status === 'Requested' && (
            <button onClick={() => { onAction(reservationId, 'Confirmed'); onClose() }} disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm transition disabled:opacity-50">
              <Check size={14} /> Approve
            </button>
          )}
          {detail.status === 'Confirmed' && (
            <button onClick={() => { onAction(reservationId, 'Seated'); onClose() }} disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-violet-100 text-violet-700 hover:bg-violet-200 transition disabled:opacity-50">
              <UserCheck size={14} /> Seat Guest
            </button>
          )}
          {detail.status === 'Seated' && (
            <button onClick={() => { onAction(reservationId, 'Completed'); onClose() }} disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 transition disabled:opacity-50">
              <LogOut size={14} /> Complete
            </button>
          )}
          {!['Cancelled', 'Completed', 'NoShow'].includes(detail.status) && (
            <button onClick={() => { onAction(reservationId, 'Cancelled'); onClose() }} disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-red-50 text-red-600 hover:bg-red-100 transition disabled:opacity-50">
              <X size={14} /> Cancel
            </button>
          )}
          <button onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 transition ml-auto">
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}
