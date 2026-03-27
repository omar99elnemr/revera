import { useState } from 'react'
import { Plus, Clock, Loader2, Bell, Armchair, X } from 'lucide-react'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useWaitlist, useCreateWaitlistEntry, useNotifyWaitlistEntry, useSeatWaitlistEntry, useCancelWaitlistEntry } from '@/hooks/useWaitlist.ts'
import { Modal } from '@/components/ui/Modal.tsx'
import { cn } from '@/lib/utils.ts'

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  return `${Math.floor(mins / 60)}h ${mins % 60}m ago`
}

export function WaitlistPage() {
  const { selectedOutletId } = useOutletStore()
  const { data: entries, isLoading } = useWaitlist(selectedOutletId ?? undefined)
  const notifyMutation = useNotifyWaitlistEntry()
  const seatMutation = useSeatWaitlistEntry()
  const cancelMutation = useCancelWaitlistEntry()
  const [showAdd, setShowAdd] = useState(false)

  const waitlist = entries ?? []

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Waitlist</h1>
          <p className="text-gray-500 text-sm mt-1">
            {waitlist.length} guest{waitlist.length !== 1 ? 's' : ''} waiting
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition"
        >
          <Plus size={18} />
          Add to Waitlist
        </button>
      </div>

      {/* Queue */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-orange-500" />
        </div>
      ) : waitlist.length === 0 ? (
        <div className="rounded-xl bg-white border border-gray-200 p-12 shadow-sm text-center">
          <Clock size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-sm mb-1">No guests on the waitlist</p>
          <p className="text-gray-400 text-xs">Add a walk-in guest to start the queue</p>
        </div>
      ) : (
        <div className="space-y-3">
          {waitlist.map((entry, idx) => (
            <div
              key={entry.id}
              className={cn(
                'rounded-xl bg-white border shadow-sm p-5 flex flex-col sm:flex-row sm:items-center gap-4 transition-all',
                entry.status === 'Notified' ? 'border-orange-300 bg-orange-50/30' : 'border-gray-200',
              )}
            >
              {/* Position */}
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-lg font-bold text-orange-600 shrink-0">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {entry.guestName ?? 'Guest'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {entry.guestPhone ?? 'No phone'} · Party of {entry.partySize}
                  </p>
                </div>
              </div>

              {/* Wait time & status */}
              <div className="flex items-center gap-6 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-gray-400">Waiting</p>
                  <p className="text-sm font-medium text-gray-700">{timeAgo(entry.arrivalTime)}</p>
                </div>

                {entry.status === 'Notified' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 text-orange-700 px-2.5 py-1 text-xs font-medium">
                    <Bell size={10} /> Notified
                  </span>
                )}

                {entry.estimatedWaitMin && (
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Est. wait</p>
                    <p className="text-sm font-medium text-gray-700">{entry.estimatedWaitMin}m</p>
                  </div>
                )}

                {entry.notes && (
                  <div className="max-w-[150px]">
                    <p className="text-xs text-gray-400 truncate" title={entry.notes}>{entry.notes}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {entry.status === 'Waiting' && (
                  <button
                    onClick={() => notifyMutation.mutate(entry.id)}
                    disabled={notifyMutation.isPending}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-orange-500 text-white hover:bg-orange-600 transition disabled:opacity-50"
                    title="Notify guest"
                  >
                    <Bell size={12} /> Notify
                  </button>
                )}
                <button
                  onClick={() => seatMutation.mutate(entry.id)}
                  disabled={seatMutation.isPending}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition disabled:opacity-50"
                  title="Seat guest"
                >
                  <Armchair size={12} /> Seat
                </button>
                <button
                  onClick={() => cancelMutation.mutate(entry.id)}
                  disabled={cancelMutation.isPending}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                  title="Remove from waitlist"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add to Waitlist Modal */}
      {showAdd && (
        <AddWaitlistModal
          outletId={selectedOutletId ?? ''}
          onClose={() => setShowAdd(false)}
        />
      )}
    </div>
  )
}

function AddWaitlistModal({ outletId, onClose }: { outletId: string; onClose: () => void }) {
  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [notes, setNotes] = useState('')

  const createMutation = useCreateWaitlistEntry()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(
      {
        outletId,
        guestName: guestName || undefined,
        guestPhone: guestPhone || undefined,
        partySize,
        notes: notes || undefined,
      },
      { onSuccess: () => onClose() },
    )
  }

  return (
    <Modal isOpen onClose={onClose} title="Add to Waitlist" size="md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Guest Name</label>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              placeholder="Guest name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              placeholder="+20 1xx xxxx xxx"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Party Size</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
              <button
                key={n}
                type="button"
                onClick={() => setPartySize(n)}
                className={cn(
                  'w-10 h-10 rounded-xl text-sm font-medium transition-all',
                  partySize === n
                    ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/30'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200',
                )}
              >
                {n}
              </button>
            ))}
            <input
              type="number"
              min={9}
              max={50}
              value={partySize > 8 ? partySize : ''}
              onChange={(e) => setPartySize(Number(e.target.value))}
              placeholder="9+"
              className="w-16 h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm text-center focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 py-2.5 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none resize-none"
            placeholder="Special requests, preferences..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50"
          >
            {createMutation.isPending && <Loader2 size={16} className="animate-spin" />}
            Add to Queue
          </button>
        </div>
      </form>
    </Modal>
  )
}
