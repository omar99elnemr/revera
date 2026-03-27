import { useState } from 'react'
import { CalendarDays, Users, UtensilsCrossed, Clock, UserPlus, Building2, Loader2, AlertTriangle, ArrowUpRight, ArrowDownRight, ChevronUp, ChevronDown, DollarSign } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore.ts'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useDashboardStats, useOutletBreakdown } from '@/hooks/useDashboard.ts'
import type { DashboardStats, TodayReservation } from '@/hooks/useDashboard.ts'
import { cn } from '@/lib/utils.ts'

/* ─── Helpers ─── */
const statusColorMap: Record<string, string> = {
  Confirmed: '#22c55e', Seated: '#8b5cf6', Requested: '#f59e0b',
  Completed: '#6b7280', Cancelled: '#dc2626', NoShow: '#ef4444',
}

function fmtChange(v: number): string {
  if (v === 0) return '0%'
  return (v > 0 ? '+' : '') + v.toFixed(1) + '%'
}

function pctChange(today: number, yesterday: number): number {
  if (yesterday === 0) return today > 0 ? 100 : 0
  return ((today - yesterday) / yesterday) * 100
}

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo' })

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-EG', { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' })

/* ─── Donut arc helper ─── */
function donutArc(_start: number, length: number): string {
  return `${length} ${100 - length}`
}

/* ─── Main Component ─── */
export function DashboardPage() {
  const { user } = useAuthStore()
  const { selectedOutletId } = useOutletStore()
  const todayStr = new Date().toISOString().split('T')[0]
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'custom'>('today')
  const [anchorDate, setAnchorDate] = useState(todayStr)
  const [fromDate, setFromDate] = useState(todayStr)
  const [toDate, setToDate] = useState(todayStr)

  const dashboardFilters = {
    range,
    anchorDate,
    from: range === 'custom' ? fromDate : undefined,
    to: range === 'custom' ? toDate : undefined,
  }

  const { data: stats, isLoading } = useDashboardStats(selectedOutletId ?? undefined, dashboardFilters)

  const isAdmin = user?.role === 'Admin' || user?.role === 'FBManager'
  const { data: outletBreakdown } = useOutletBreakdown(isAdmin)

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  })()

  if (isLoading || !stats) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-orange-500" />
      </div>
    )
  }

  const resPct = pctChange(stats.todayReservations, stats.yesterdayReservations)
  const coversPct = pctChange(stats.todayCovers, stats.yesterdayCovers)
  const custPct = pctChange(stats.newCustomersThisWeek, stats.newCustomersLastWeek)

  return (
    <div>
      {/* ═══ Greeting ═══ */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{greeting}, {user?.name?.split(' ')[0]}</h1>
        <p className="text-sm text-gray-500 mt-0.5">General Insights</p>
      </div>

      {/* ═══ Filters ═══ */}
      <div className="rounded-xl bg-white border border-gray-200 p-4 shadow-sm mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as 'today' | 'week' | 'month' | 'custom')}
            className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
          >
            <option value="today">Today</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
            <option value="custom">Custom Range</option>
          </select>

          {range !== 'custom' ? (
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            />
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              />
              <span className="text-xs text-gray-400">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              />
            </div>
          )}

          <span className="ml-auto text-xs font-medium text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1">
            {stats.rangeLabel}: {stats.rangeStart} → {stats.rangeEnd}
          </span>
        </div>
      </div>

      {/* ═══ ROW 1: KPI Cards ═══ */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <KpiCard icon={CalendarDays} iconBg="bg-orange-500/15" iconColor="text-orange-500" value={stats.todayReservations} label={`Reservations (${stats.rangeLabel})`} change={resPct} changeLabel="vs previous period" />
        <KpiCard icon={Users} iconBg="bg-blue-500/15" iconColor="text-blue-500" value={stats.todayCovers} label={`Covers (${stats.rangeLabel})`} change={coversPct} changeLabel="vs previous period" />
        <KpiCard icon={DollarSign} iconBg="bg-emerald-500/15" iconColor="text-emerald-500" value={`${Number(stats.totalRevenue).toLocaleString()} EGP`} label={`Revenue (${stats.rangeLabel})`} />
        <KpiCard icon={UserPlus} iconBg="bg-emerald-500/15" iconColor="text-emerald-500" value={stats.newCustomersThisWeek} label="New Customers" change={custPct} changeLabel="this week" />
        <KpiCard icon={UtensilsCrossed} iconBg="bg-amber-500/15" iconColor="text-amber-500" value={`${stats.availableTables}/${stats.totalTables}`} label="Available Tables" />
        <KpiCard icon={Clock} iconBg="bg-rose-500/15" iconColor="text-rose-500" value={stats.waitlistCount} label="Waitlist" />
      </div>

      {/* ═══ ROW 2: Summary Stat Pills ═══ */}
      <SummaryPills stats={stats} />

      {/* ═══ ROW 3: Per-Outlet Breakdown (admin/FB only) ═══ */}
      {isAdmin && outletBreakdown && outletBreakdown.length > 1 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
          {outletBreakdown.map(o => (
            <div key={o.id} className="rounded-xl bg-white border border-gray-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-500/10"><Building2 size={14} className="text-blue-500" /></div>
                <span className="text-xs font-semibold text-gray-900 truncate">{o.name}</span>
              </div>
              <p className="text-2xl font-bold text-blue-600">{o.totalReservations}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Reservations</p>
              <div className="mt-1.5 flex items-center gap-1">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-orange-500/10 text-orange-600">Today {o.todayReservations}</span>
                <span className="text-[10px] text-gray-400">{o.todayCovers} covers</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ═══ ROW 4: Chart + Donut ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <WeekBarChart weekChart={stats.weekChart} rangeLabel={stats.rangeLabel} />
        <StatusDonut statusDistribution={stats.statusDistribution} noShowRate={stats.noShowRate} />
      </div>

      {/* ═══ ROW 5: Today's Reservations Table ═══ */}
      <TodayReservationsTable list={stats.todayReservationsList} rangeLabel={stats.rangeLabel} />

      {/* ═══ ROW 6: Pending + Future Unconfirmed ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending confirmation */}
        <div className="rounded-xl bg-white border border-gray-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Clock size={14} className="text-amber-500" /> Pending Confirmation
          </h3>
          {stats.pendingConfirmation.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No pending reservations today</p>
          ) : (
            <div className="space-y-2">
              {stats.pendingConfirmation.map(r => (
                <div key={r.id} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{r.guestName}</p>
                    <p className="text-xs text-gray-500">{fmtTime(r.reservationStart)} · {r.partySize} covers</p>
                  </div>
                  {r.tableName && <span className="text-xs px-2 py-1 rounded bg-white text-gray-500 border border-gray-200">{r.tableName}</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Future unconfirmed */}
        <div className="rounded-xl bg-white border border-gray-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <AlertTriangle size={14} className="text-red-500" /> Future Unconfirmed
          </h3>
          {stats.futureUnconfirmed.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No future unconfirmed reservations</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-2 font-semibold text-gray-400">Date</th>
                    <th className="text-left py-2 font-semibold text-gray-400">Guest</th>
                    <th className="text-center py-2 font-semibold text-gray-400">Covers</th>
                    <th className="text-left py-2 font-semibold text-gray-400">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.futureUnconfirmed.map(f => (
                    <tr key={f.id} className="border-b border-gray-50">
                      <td className="py-2 text-gray-900">{fmtDate(f.reservationStart)}</td>
                      <td className="py-2">
                        <span className="font-medium text-blue-600">{f.guestName}</span>
                        {f.guestPhone && <span className="block text-gray-400">{f.guestPhone}</span>}
                      </td>
                      <td className="py-2 text-center text-gray-900">{f.partySize}</td>
                      <td className="py-2 text-gray-500">{f.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════ Sub-Components ═══════════════════════ */

function KpiCard({ icon: Icon, iconBg, iconColor, value, label, change, changeLabel }: {
  icon: React.ElementType; iconBg: string; iconColor: string; value: string | number; label: string
  change?: number; changeLabel?: string
}) {
  return (
    <div className="rounded-xl bg-white border border-gray-200 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', iconBg)}>
          <Icon size={18} className={iconColor} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-[11px] font-medium text-gray-500">{label}</p>
        </div>
      </div>
      {change !== undefined && changeLabel && (
        <div className={cn('mt-2 text-xs font-semibold', change >= 0 ? 'text-emerald-600' : 'text-red-500')}>
          {change >= 0 ? <ArrowUpRight size={12} className="inline mr-0.5" /> : <ArrowDownRight size={12} className="inline mr-0.5" />}
          {fmtChange(change)} <span className="font-normal text-gray-400">{changeLabel}</span>
        </div>
      )}
    </div>
  )
}

function SummaryPills({ stats }: { stats: DashboardStats }) {
  const dist = stats.statusDistribution
  const get = (s: string) => dist.find(d => d.status === s)?.count ?? 0
  const total = dist.reduce((a, b) => a + b.count, 0)

  const pills = [
    { label: 'Total', value: total, color: 'text-orange-600' },
    { label: 'Confirmed', value: get('Confirmed'), color: 'text-emerald-600' },
    { label: 'Checked In', value: get('Seated'), color: 'text-violet-600' },
    { label: 'Requested', value: get('Requested'), color: 'text-amber-600' },
    { label: 'No Shows', value: get('NoShow'), color: 'text-red-500' },
    { label: 'Cancelled', value: get('Cancelled'), color: 'text-red-700' },
  ]

  return (
    <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
      {pills.map(p => (
        <div key={p.label} className="rounded-xl bg-white border border-gray-200 py-2 px-3 text-center shadow-sm">
          <p className={cn('text-lg font-bold', p.color)}>{p.value}</p>
          <p className="text-[10px] uppercase tracking-wider font-medium text-gray-400">{p.label}</p>
        </div>
      ))}
    </div>
  )
}

function WeekBarChart({ weekChart, rangeLabel }: { weekChart: DashboardStats['weekChart']; rangeLabel: string }) {
  const maxVal = Math.max(1, ...weekChart.map(d => d.reservations + d.walkIns))

  return (
    <div className="lg:col-span-7 rounded-xl bg-white border border-gray-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">Reservations ({rangeLabel})</h3>
      <div className="flex items-center gap-4 mb-3 text-[10px] text-gray-400">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" /> Reservations</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Walk-ins</span>
      </div>
      {weekChart.length > 0 ? (
        <div className="flex items-end gap-2" style={{ height: 160 }}>
          {weekChart.map(d => {
            const rPct = (d.reservations / maxVal) * 100
            const wPct = (d.walkIns / maxVal) * 100
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex gap-0.5 items-end" style={{ height: 130 }}>
                  <div className="flex-1 rounded-t-sm bg-blue-500 transition-all" style={{ height: `${rPct}%`, minHeight: d.reservations > 0 ? 2 : 0 }} title={`${d.reservations} reservations`} />
                  <div className="flex-1 rounded-t-sm bg-emerald-500 transition-all" style={{ height: `${wPct}%`, minHeight: d.walkIns > 0 ? 2 : 0 }} title={`${d.walkIns} walk-ins`} />
                </div>
                <span className="text-[10px] font-medium text-gray-500">{d.day}</span>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex items-center justify-center h-40 text-gray-400 text-sm">No data</div>
      )}
    </div>
  )
}

function StatusDonut({ statusDistribution, noShowRate }: { statusDistribution: DashboardStats['statusDistribution']; noShowRate: number }) {
  const segments = statusDistribution
    .filter(s => s.count > 0)
    .map(s => ({ ...s, color: statusColorMap[s.status] ?? '#6b7280' }))
  const total = segments.reduce((a, b) => a + b.count, 0)

  let cumulative = 0
  const arcs = segments.map(seg => {
    const pct = total > 0 ? (seg.count / total) * 100 : 0
    const start = cumulative
    cumulative += pct
    return { ...seg, pct: Math.round(pct), start }
  })

  return (
    <div className="lg:col-span-5 rounded-xl bg-white border border-gray-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">Today's Status</h3>
      <div className="flex flex-col items-center">
        <div className="relative" style={{ width: 140, height: 140 }}>
          <svg viewBox="0 0 36 36" className="w-full h-full" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="3.5" stroke="#e5e7eb" />
            {arcs.map((seg, i) => (
              <circle key={i} cx="18" cy="18" r="15.9155" fill="none"
                stroke={seg.color} strokeWidth="3.5"
                strokeDasharray={donutArc(seg.start, seg.pct)}
                strokeDashoffset={-seg.start}
                strokeLinecap="round"
                style={{ transition: 'all 0.5s' }}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-gray-900">{total}</span>
            <span className="text-[9px] uppercase tracking-wider text-gray-400">Total</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 justify-center">
          {arcs.map(seg => (
            <div key={seg.status} className="flex items-center gap-1 text-[10px]">
              <span className="w-2 h-2 rounded-full inline-block" style={{ background: seg.color }} />
              <span className="text-gray-500">{seg.status} {seg.pct}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2">
        <AlertTriangle size={13} className="text-amber-500" />
        <span className="text-xs text-gray-500">30-day no-show rate:</span>
        <span className="text-xs font-semibold text-gray-900">{noShowRate}%</span>
      </div>
    </div>
  )
}

function TodayReservationsTable({ list, rangeLabel }: { list: TodayReservation[]; rangeLabel: string }) {
  const [sortBy, setSortBy] = useState<'time' | 'guest' | 'covers' | 'status'>('time')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const toggle = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortBy(col); setSortDir('asc') }
  }

  const sorted = [...list].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    switch (sortBy) {
      case 'time': return a.reservationStart.localeCompare(b.reservationStart) * dir
      case 'guest': return (a.guestName || '').localeCompare(b.guestName || '') * dir
      case 'covers': return (a.partySize - b.partySize) * dir
      case 'status': return a.status.localeCompare(b.status) * dir
      default: return 0
    }
  })

  const renderSortIcon = (col: typeof sortBy) =>
    sortBy === col
      ? (sortDir === 'asc' ? <ChevronUp size={10} className="inline ml-0.5" /> : <ChevronDown size={10} className="inline ml-0.5" />)
      : null

  const statusBadge = (s: string) => {
    const c = statusColorMap[s] ?? '#6b7280'
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ backgroundColor: c + '18', color: c, border: `1px solid ${c}30` }}>{s}</span>
  }

  return (
    <div className="rounded-xl bg-white border border-gray-200 p-5 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-900">Reservations ({rangeLabel})</h3>
        <span className="text-xs text-gray-400">{list.length} reservations</span>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">No reservations for the selected period</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 font-semibold text-gray-400 cursor-pointer select-none" onClick={() => toggle('time')}>Time {renderSortIcon('time')}</th>
                <th className="text-left py-2 font-semibold text-gray-400">Code</th>
                <th className="text-left py-2 font-semibold text-gray-400 cursor-pointer select-none" onClick={() => toggle('guest')}>Guest {renderSortIcon('guest')}</th>
                <th className="text-left py-2 font-semibold text-gray-400">Phone</th>
                <th className="text-center py-2 font-semibold text-gray-400 cursor-pointer select-none" onClick={() => toggle('covers')}>Covers {renderSortIcon('covers')}</th>
                <th className="text-center py-2 font-semibold text-gray-400 cursor-pointer select-none" onClick={() => toggle('status')}>Status {renderSortIcon('status')}</th>
                <th className="text-left py-2 font-semibold text-gray-400">Table</th>
                <th className="text-left py-2 font-semibold text-gray-400">Source</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(r => (
                <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="py-2.5 font-medium text-gray-900">{fmtTime(r.reservationStart)}</td>
                  <td className="py-2.5 text-gray-400">{r.confirmationCode || '—'}</td>
                  <td className="py-2.5 font-medium text-gray-900">{r.guestName}</td>
                  <td className="py-2.5 text-gray-400">{r.guestPhone || '—'}</td>
                  <td className="py-2.5 text-center font-semibold text-gray-900">{r.partySize}</td>
                  <td className="py-2.5 text-center">{statusBadge(r.status)}</td>
                  <td className="py-2.5 text-gray-400">{r.tableName || '—'}</td>
                  <td className="py-2.5 text-gray-400">{r.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
