import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Phone, Mail, Star, ShieldBan, Loader2, Users, UserPlus, Cake, ExternalLink, Download, FileSpreadsheet, FileText, Copy, Upload } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useGuests, useCreateGuest, useGuestReservations, useDeleteGuest } from '@/hooks/useGuests.ts'
import { Modal } from '@/components/ui/Modal.tsx'
import { PhoneInput } from '@/components/ui/PhoneInput.tsx'
import { SortableColumnHeader, applySorting, handleSortToggle } from '@/components/ui/SortableColumnHeader.tsx'
import type { SortDirection } from '@/components/ui/SortableColumnHeader.tsx'
import { TablePagination } from '@/components/ui/TablePagination.tsx'
import { BulkImportModal } from '@/components/ui/BulkImportModal.tsx'
import { exportToExcel, exportToCSV, copyToClipboard } from '@/utils/exportHelpers.ts'
import { extractError } from '@/lib/extractError.ts'
import { cn } from '@/lib/utils.ts'
import api from '@/lib/api.ts'
import type { Guest } from '@/types/models.ts'
import { BlacklistView } from './BlacklistView.tsx'
import { BirthdaysView } from './BirthdaysView.tsx'
import toast from 'react-hot-toast'

interface TagDef { id: string; name: string; color: string; scope: string; isActive: boolean }

function useGuestTagDefs() {
  return useQuery<TagDef[]>({
    queryKey: ['tags', 'Guest'],
    queryFn: async () => { const { data } = await api.get('/tags', { params: { scope: 'Guest' } }); return data },
  })
}

const vipColors: Record<string, string> = {
  None: 'bg-gray-100 text-gray-500',
  Regular: 'bg-blue-100 text-blue-600',
  Silver: 'bg-slate-100 text-slate-600',
  Gold: 'bg-amber-100 text-amber-700',
  Platinum: 'bg-violet-100 text-violet-700',
  VIP: 'bg-emerald-100 text-emerald-700',
  VVIP: 'bg-purple-100 text-purple-700',
  Celebrity: 'bg-pink-100 text-pink-700',
  Critic: 'bg-red-100 text-red-700',
}

export function GuestsPage() {
  const [pageTab, setPageTab] = useState<'list' | 'birthdays' | 'blacklist'>('list')
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [vipFilter, setVipFilter] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [showCreate, setShowCreate] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [sortField, setSortField] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const navigate = useNavigate()

  const { data: guestTags } = useGuestTagDefs()
  const { data, isLoading } = useGuests({ search: search || undefined, tagId: tagFilter || undefined, vipStatus: vipFilter || undefined, page, pageSize: perPage })

  const guests = data?.data ?? []
  const total = data?.total ?? 0

  // Client-side sort on the current page of data
  const sortedGuests = applySorting(guests as unknown as Record<string, unknown>[], sortField, sortDirection) as unknown as typeof guests

  const onSort = (field: string) => handleSortToggle(field, sortField, sortDirection, setSortField, setSortDirection)

  // Export helpers
  const prepareExportData = () => sortedGuests.map(g => ({
    Name: g.name,
    Phone: g.phone ?? '',
    Email: g.email ?? '',
    'VIP Status': g.vipStatus,
    Visits: g.visitCount,
    'No Shows': g.noShowCount ?? 0,
    'Lifetime Spend (EGP)': g.lifetimeSpend != null ? Number(g.lifetimeSpend).toFixed(0) : '0',
    'Created At': new Date(g.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  }))

  const handleExportExcel = () => { exportToExcel(prepareExportData(), 'Reserva_Guests', 'Guests'); toast.success('Excel exported') }
  const handleExportCSV = () => { exportToCSV(prepareExportData(), 'Reserva_Guests'); toast.success('CSV exported') }
  const handleCopy = () => { copyToClipboard(prepareExportData()); toast.success('Copied to clipboard') }
  const handleExportPDF = () => {
    import('@/utils/exportUtils.ts').then(({ exportToPDF }) => {
      exportToPDF(prepareExportData(), 'Reserva_Guests', 'Guests Directory', 'landscape')
      toast.success('PDF exported')
    })
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Guests</h1>
          <p className="text-gray-500 text-sm mt-1">
            {total} guest{total !== 1 ? 's' : ''} in your CRM
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Export buttons */}
          <div className="hidden sm:flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
            <button onClick={handleExportExcel} title="Export Excel" className="p-2 rounded-lg hover:bg-zinc-100 transition text-zinc-500 hover:text-emerald-600"><FileSpreadsheet size={16} /></button>
            <button onClick={handleExportCSV} title="Export CSV" className="p-2 rounded-lg hover:bg-zinc-100 transition text-zinc-500 hover:text-blue-600"><Download size={16} /></button>
            <button onClick={handleExportPDF} title="Export PDF" className="p-2 rounded-lg hover:bg-zinc-100 transition text-zinc-500 hover:text-red-600"><FileText size={16} /></button>
            <button onClick={handleCopy} title="Copy to Clipboard" className="p-2 rounded-lg hover:bg-zinc-100 transition text-zinc-500 hover:text-violet-600"><Copy size={16} /></button>
          </div>
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 rounded-xl bg-white border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
          >
            <Upload size={16} />
            Import
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition"
          >
            <UserPlus size={18} />
            Add Guest
          </button>
        </div>
      </div>

      {/* Page tabs */}
      <div className="flex gap-1 mb-4 border-b border-gray-200 pb-2">
        <button onClick={() => setPageTab('list')} className={cn('flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors border-b-2', pageTab === 'list' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300')}><Users size={16} /> All Customers</button>
        <button onClick={() => setPageTab('birthdays')} className={cn('flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors border-b-2', pageTab === 'birthdays' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300')}><Cake size={16} /> Birthdays</button>
        <button onClick={() => setPageTab('blacklist')} className={cn('flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors border-b-2', pageTab === 'blacklist' ? 'border-red-500 text-red-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300')}><ShieldBan size={16} /> Blacklist</button>
      </div>

      {pageTab === 'birthdays' ? (
        <BirthdaysView />
      ) : pageTab === 'blacklist' ? (
        <BlacklistView onSelectGuest={(guest) => navigate('/guests/' + guest.id)} />
      ) : (
      <>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by name, phone, or email..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition"
          />
        </div>
        {guestTags && guestTags.length > 0 && (
          <select
            value={tagFilter}
            onChange={(e) => { setTagFilter(e.target.value); setPage(1) }}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
          >
            <option value="">All Tags</option>
            {guestTags.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        )}
        <select
          value={vipFilter}
          onChange={(e) => { setVipFilter(e.target.value); setPage(1) }}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
        >
          <option value="">All VIP Status</option>
          <option value="None">None</option>
          <option value="Regular">Regular</option>
          <option value="Silver">Silver</option>
          <option value="Gold">Gold</option>
          <option value="Platinum">Platinum</option>
          <option value="VIP">VIP</option>
          <option value="VVIP">VVIP</option>
          <option value="Celebrity">Celebrity</option>
          <option value="Critic">Critic</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={24} className="animate-spin text-orange-500" />
          </div>
        ) : guests.length === 0 ? (
          <div className="py-20 text-center">
            <Users size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-sm">
              {search ? 'No guests match your search.' : 'No guests yet. Add your first guest to start building your CRM.'}
            </p>
            {!search && (
              <button
                onClick={() => setShowCreate(true)}
                className="mt-4 text-sm font-medium text-orange-600 hover:text-orange-700 transition"
              >
                Add your first guest
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <SortableColumnHeader field="name" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>Name</SortableColumnHeader>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <SortableColumnHeader field="visitCount" sortField={sortField} sortDirection={sortDirection} onSort={onSort} align="center">Visits</SortableColumnHeader>
                  <SortableColumnHeader field="lifetimeSpend" sortField={sortField} sortDirection={sortDirection} onSort={onSort} align="right">Spend</SortableColumnHeader>
                  <SortableColumnHeader field="createdAt" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>Created</SortableColumnHeader>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sortedGuests.map((g) => (
                    <tr key={g.id} onClick={() => navigate(`/guests/${g.id}`)} className="hover:bg-orange-50/50 transition-colors cursor-pointer">
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-gray-900">{g.name}</div>
                      {g.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {g.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="inline-block rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
                              {tag}
                            </span>
                          ))}
                          {g.tags.length > 3 && <span className="text-[10px] text-gray-400">+{g.tags.length - 3}</span>}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500">
                      {g.email && <div className="text-xs">{g.email}</div>}
                      {g.phone && <div className="text-xs">{g.phone}</div>}
                    </td>
                    <td className="px-4 py-3.5">
                      {g.vipStatus !== 'None' ? (
                        <span className={cn('inline-flex items-center gap-1 rounded bg-orange-100 px-2 py-1 text-xs font-medium text-orange-700')}>
                          {g.vipStatus}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {g.isBlocked ? (
                        <span className="text-xs px-2 py-1 rounded-full font-medium bg-red-100 text-red-600">Blocked</span>
                      ) : g.totalReservations <= 1 ? (
                        <span className="text-xs px-2 py-1 rounded-full font-medium bg-emerald-100 text-emerald-700">New Guest</span>
                      ) : (
                        <span className="text-xs px-2 py-1 rounded-full font-medium bg-gray-100 text-gray-600">Active</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center text-gray-900 text-sm">{g.visitCount}</td>
                    <td className="px-4 py-3.5 text-right font-medium text-orange-600 text-sm">
                      {g.lifetimeSpend != null ? `EGP ${Number(g.lifetimeSpend).toFixed(0)}` : 'EGP 0'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">
                      {new Date(g.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <TablePagination
          currentPage={page}
          totalItems={total}
          itemsPerPage={perPage}
          onPageChange={setPage}
          onItemsPerPageChange={(v) => { setPerPage(v); setPage(1) }}
        />
      </div>

      </>
      )}

      {/* Create Guest Modal */}
      {showCreate && <CreateGuestModal onClose={() => setShowCreate(false)} />}

      {/* Bulk Import Modal */}
      {showImport && (
        <BulkImportModal
          onClose={() => setShowImport(false)}
          onSuccess={() => { setShowImport(false) }}
        />
      )}


    </div>
  )
}

function CreateGuestModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [vipStatus, setVipStatus] = useState('None')
  const [seatingPreference, setSeatingPreference] = useState('NoPreference')
  const [birthday, setBirthday] = useState('')
  const [tagsStr, setTagsStr] = useState('')

  const createMutation = useCreateGuest()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const tags = tagsStr.split(',').map(t => t.trim()).filter(Boolean)
    createMutation.mutate(
      {
        name,
        phone: phone || undefined,
        email: email || undefined,
        vipStatus,
        seatingPreference,
        birthday: birthday || undefined,
        tags,
        dietaryRestrictions: [],
      },
      { onSuccess: () => onClose() },
    )
  }

  const errorMsg = createMutation.error ? extractError(createMutation.error, 'Failed to add guest') : null

  return (
    <Modal isOpen onClose={onClose} title="Add Guest" size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>
        )}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Full Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            placeholder="Full name"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
            <PhoneInput value={phone} onChange={setPhone} placeholder="Phone number" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              placeholder="guest@email.com"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">VIP Status</label>
            <select
              value={vipStatus}
              onChange={(e) => setVipStatus(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            >
              <option value="None">None</option>
              <option value="Silver">Silver</option>
              <option value="Gold">Gold</option>
              <option value="Platinum">Platinum</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Seating Pref</label>
            <select
              value={seatingPreference}
              onChange={(e) => setSeatingPreference(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            >
              <option value="NoPreference">No Preference</option>
              <option value="Indoor">Indoor</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Window">Window</option>
              <option value="Private">Private</option>
              <option value="BarArea">Bar Area</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Birthday</label>
            <input
              type="date"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Tags</label>
          <input
            value={tagsStr}
            onChange={(e) => setTagsStr(e.target.value)}
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            placeholder="Regular, Birthday Week, VIP (comma-separated)"
          />
        </div>

        {/* Actions */}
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
            Add Guest
          </button>
        </div>
      </form>
    </Modal>
  )
}

