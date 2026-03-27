import { useState } from 'react'
import { CheckCircle2, Loader2, Search } from 'lucide-react'
import { useGuests } from '@/hooks/useGuests.ts'
import type { Guest } from '@/types/models.ts'

export function BlacklistView({ onSelectGuest }: { onSelectGuest: (g: Guest) => void }) {
  const [search, setSearch] = useState('')
  const { data, isLoading } = useGuests({ isBlocked: true, search: search || undefined })

  const blacklisted = data?.data ?? []

  return (
    <div className="space-y-4">
      <div className="flex gap-3 mb-6">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search blacklist..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-red-400 focus:ring-2 focus:ring-red-500/20 focus:outline-none transition"
          />
        </div>
      </div>

      <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={24} className="animate-spin text-red-500" />
          </div>
        ) : blacklisted.length === 0 ? (
          <div className="py-20 text-center">
            <CheckCircle2 size={40} className="mx-auto text-emerald-500 mb-3" />
            <p className="text-gray-500 text-sm">No blacklisted guests found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {blacklisted.map((c) => (
                  <tr key={c.id} onClick={() => onSelectGuest(c)} className="hover:bg-red-50/50 transition-colors cursor-pointer">
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-gray-900">{c.name}</div>
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-sm">
                      {c.phone && <div>{c.phone}</div>}
                      {c.email && <div>{c.email}</div>}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-sm font-medium text-red-600">{c.blockReason || 'No reason provided'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
