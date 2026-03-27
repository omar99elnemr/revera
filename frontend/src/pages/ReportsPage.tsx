import { useState, useMemo } from 'react'
import { BarChart3, Users, CalendarX2, UserX, TrendingUp, Clock, Crown, Armchair, Calendar, Download, DollarSign, Star, CheckCircle2, UserPlus, Footprints, Building2, FileText, PieChart, ArrowUpDown, FileSpreadsheet, Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { useOutletStore } from '@/stores/outletStore.ts'
import {
  useReportSummary,
  useDailyCovers,
  useHourlyDistribution,
  useTopGuests,
  useTopSpenders,
  useTableUtilization,
  useDayOfWeek,
  useNewCustomersPerMonth,
  useWalkinsVsReserved,
  useAttendedVsWalkins,
  useRegularVsNew,
  useMonthlyVisits,
  useAdvancedRevenue,
  useAllCustomers,
  useVenueTotals,
} from '@/hooks/useReports.ts'
import { cn } from '@/lib/utils.ts'
import { exportToExcel, copyToClipboard } from '@/utils/exportHelpers.ts'

type Preset = '7d' | '30d' | '90d' | '365d' | 'custom'
type ReportType = 'dashboard' | 'revenue' | 'top-guests' | 'top-spenders' | 'walkins-vs-reserved' | 'new-customers' | 'regular-vs-new' | 'monthly-visits' | 'all-customers' | 'venue-totals'

const reportTypes: { key: ReportType; label: string; icon: React.ElementType; desc: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: BarChart3, desc: 'Overview KPIs, charts, sources' },
  { key: 'revenue', label: 'Revenue Report', icon: DollarSign, desc: 'Revenue by source, type, daily' },
  { key: 'top-guests', label: 'Top Visiting', icon: Crown, desc: 'Top guests by visit count' },
  { key: 'top-spenders', label: 'Top Spending', icon: DollarSign, desc: 'Top guests by total spent' },
  { key: 'walkins-vs-reserved', label: 'Walk-ins vs Reserved', icon: Footprints, desc: 'Daily breakdown by source' },
  { key: 'new-customers', label: 'New Customers / Month', icon: UserPlus, desc: 'New guest registrations' },
  { key: 'regular-vs-new', label: 'Regular vs New', icon: ArrowUpDown, desc: 'Returning vs first-time guests' },
  { key: 'monthly-visits', label: 'Monthly Visits', icon: Calendar, desc: 'Reservations & revenue / month' },
  { key: 'all-customers', label: 'All Customers', icon: Users, desc: 'Full customer directory' },
  { key: 'venue-totals', label: 'Venue Totals', icon: Building2, desc: 'Per-outlet summary' },
]

function getDateRange(preset: Preset): { from: string; to: string } {
  const to = new Date()
  const toStr = to.toISOString().slice(0, 10)
  const days = preset === '7d' ? 6 : preset === '30d' ? 29 : preset === '365d' ? 364 : 89
  const from = new Date(to)
  from.setDate(from.getDate() - days)
  return { from: from.toISOString().slice(0, 10), to: toStr }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function prepareReportExportData(reportType: ReportType, data: Record<string, any>): Record<string, unknown>[] {
  switch (reportType) {
    case 'top-guests':
      return (data.topGuests ?? []).map((g: any) => ({ Name: g.name, Phone: g.phone ?? '', VIP: g.vipStatus, Visits: g.visits, Covers: g.totalCovers }))
    case 'top-spenders':
      return (data.topSpenders ?? []).map((s: any) => ({ Name: s.name, Phone: s.phone ?? '', VIP: s.vipStatus, 'Total Spent (EGP)': s.totalSpent, Visits: s.visits }))
    case 'all-customers':
      return (data.allCustomers ?? []).map((c: any) => ({ Name: c.name, Phone: c.phone ?? '', Email: c.email ?? '', VIP: c.vipStatus, Visits: c.visitCount, 'Lifetime Spend': c.lifetimeSpend ?? 0, 'No Shows': c.noShowCount }))
    case 'monthly-visits':
      return (data.monthlyVisits ?? []).map((m: any) => ({ Month: m.label, Reservations: m.reservations, Covers: m.covers, 'Walk-ins': m.walkins, Online: m.online, 'Revenue (EGP)': m.revenue }))
    case 'venue-totals':
      return (data.venueTotals ?? []).map((v: any) => ({ Outlet: v.outletName, Total: v.total, Completed: v.completed, Cancelled: v.cancelled, 'No Show': v.noShow, Covers: v.covers, 'Revenue (EGP)': v.revenue }))
    case 'dashboard':
    case 'revenue': {
      if (!data.summary) return []
      const s = data.summary
      return [{ Metric: 'Total Reservations', Value: s.totalReservations }, { Metric: 'Total Covers', Value: s.totalCovers }, { Metric: 'Completed', Value: s.completedCount }, { Metric: 'Cancellation Rate', Value: `${s.cancellationRate}%` }, { Metric: 'No-Show Rate', Value: `${s.noShowRate}%` }, { Metric: 'Revenue (EGP)', Value: s.totalRevenue }, { Metric: 'Avg Spend/Cover', Value: s.avgSpendPerCover }]
    }
    default: {
      const dc = data.dailyCovers ?? []
      if (dc.length > 0) return dc.map((d: any) => ({ Date: d.date, Reservations: d.reservations, Covers: d.covers }))
      return []
    }
  }
}

export function ReportsPage() {
  const { selectedOutletId } = useOutletStore()
  const outletId = selectedOutletId ?? ''

  const [preset, setPreset] = useState<Preset>('30d')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [reportType, setReportType] = useState<ReportType>('dashboard')

  const { from, to } = useMemo(() => {
    if (preset === 'custom' && customFrom && customTo) return { from: customFrom, to: customTo }
    return getDateRange(preset)
  }, [preset, customFrom, customTo])

  const filters = { outletId, from, to }

  // Dashboard data
  const { data: summary } = useReportSummary(filters)
  const { data: dailyCovers } = useDailyCovers(filters)
  const { data: hourly } = useHourlyDistribution(filters)
  const { data: topGuests } = useTopGuests(filters)
  const { data: tableUtil } = useTableUtilization(filters)
  const { data: topSpenders } = useTopSpenders(filters)
  const { data: dayOfWeek } = useDayOfWeek(filters)

  // New report data
  const { data: newCustomers } = useNewCustomersPerMonth({ from, to })
  const { data: walkinsData } = useWalkinsVsReserved(filters)
  const { data: attendedData } = useAttendedVsWalkins(filters)
  const { data: regularVsNew } = useRegularVsNew(filters)
  const { data: monthlyVisits } = useMonthlyVisits(filters)
  const { data: advRevenue } = useAdvancedRevenue(filters)
  const { data: allCustomers } = useAllCustomers({ sortBy: 'spend', limit: 100 })
  const { data: venueTotals } = useVenueTotals({ from, to })

  const maxDailyCovers = useMemo(() => Math.max(...(dailyCovers ?? []).map(d => d.covers), 1), [dailyCovers])
  const maxHourlyCovers = useMemo(() => Math.max(...(hourly ?? []).map(h => h.covers), 1), [hourly])
  const maxDowCovers = useMemo(() => Math.max(...(dayOfWeek ?? []).map(d => d.covers), 1), [dayOfWeek])
  const maxTableBookings = useMemo(() => Math.max(...(tableUtil ?? []).map(t => t.bookings), 1), [tableUtil])

  const sourceTotal = summary ? summary.sourceBreakdown.walkIn + summary.sourceBreakdown.online + summary.sourceBreakdown.phone + summary.sourceBreakdown.hostess : 0

  const downloadServerCSV = (type: string) => {
    const url = `/api/reports/export?reportType=${type}&from=${from}&to=${to}${outletId ? `&outletId=${outletId}` : ''}`
    window.open(url, '_blank')
  }

  const downloadCSV = () => {
    const rows: string[][] = [['Report', 'Metric', 'Value']]
    if (summary) {
      rows.push(['Summary', 'Total Reservations', String(summary.totalReservations)])
      rows.push(['Summary', 'Total Covers', String(summary.totalCovers)])
      rows.push(['Summary', 'Completed', String(summary.completedCount)])
      rows.push(['Summary', 'Cancellation Rate', `${summary.cancellationRate}%`])
      rows.push(['Summary', 'No-Show Rate', `${summary.noShowRate}%`])
      rows.push(['Revenue', 'Total Revenue (EGP)', String(summary.totalRevenue)])
      rows.push(['Revenue', 'Avg Spend Per Cover (EGP)', String(summary.avgSpendPerCover)])
    }
    if (dailyCovers) dailyCovers.forEach(d => rows.push(['Daily Covers', d.date, String(d.covers)]))
    if (topGuests) topGuests.forEach(g => rows.push(['Top Guest', g.name, String(g.visits)]))
    if (topSpenders) topSpenders.forEach(s => rows.push(['Top Spender', s.name, `${s.totalSpent} EGP`]))
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `reserva-report-${from}-${to}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex gap-6 h-full">
      {/* ─── Report Type Sidebar ─── */}
      <div className="w-56 shrink-0">
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden sticky top-4">
          <div className="p-3 border-b border-gray-100">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Report Types</h3>
          </div>
          <div className="p-1.5 space-y-0.5">
            {reportTypes.map(r => (
              <button key={r.key} onClick={() => setReportType(r.key)}
                className={cn('w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition text-sm',
                  reportType === r.key ? 'bg-orange-50 text-orange-700 font-medium' : 'text-gray-600 hover:bg-gray-50')}>
                <r.icon size={14} className={reportType === r.key ? 'text-orange-500' : 'text-gray-400'} />
                <span className="truncate">{r.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <div className="flex-1 min-w-0 space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
            <p className="text-gray-500 text-sm mt-0.5">{reportTypes.find(r => r.key === reportType)?.desc}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={downloadCSV}
              className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition')}>
              <Download size={14} /> CSV
            </button>
            <button onClick={() => {
              const data = prepareReportExportData(reportType, { summary, dailyCovers, topGuests, topSpenders, allCustomers, monthlyVisits, venueTotals })
              if (data.length > 0) { exportToExcel(data, `Reserva_${reportType}`, reportType); toast.success('Excel exported') } else { toast.error('No data to export') }
            }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition">
              <FileSpreadsheet size={14} /> Excel
            </button>
            <button onClick={() => {
              const data = prepareReportExportData(reportType, { summary, dailyCovers, topGuests, topSpenders, allCustomers, monthlyVisits, venueTotals })
              if (data.length > 0) { import('@/utils/exportUtils.ts').then(({ exportToPDF }) => { exportToPDF(data, `Reserva_${reportType}`, `${reportTypes.find(r => r.key === reportType)?.label ?? 'Report'}`, 'landscape'); toast.success('PDF exported') }) } else { toast.error('No data to export') }
            }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition">
              <FileText size={14} /> PDF
            </button>
            <button onClick={() => {
              const data = prepareReportExportData(reportType, { summary, dailyCovers, topGuests, topSpenders, allCustomers, monthlyVisits, venueTotals })
              if (data.length > 0) { copyToClipboard(data); toast.success('Copied to clipboard') } else { toast.error('No data to copy') }
            }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition">
              <Copy size={14} /> Copy
            </button>
            {(['7d', '30d', '90d', '365d'] as Preset[]).map(p => (
              <button key={p} onClick={() => setPreset(p)}
                className={cn('px-3 py-1.5 rounded-lg text-sm font-medium transition',
                  preset === p ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}>
                {p === '7d' ? '7D' : p === '30d' ? '30D' : p === '90d' ? '90D' : '1Y'}
              </button>
            ))}
            <button onClick={() => setPreset('custom')}
              className={cn('px-3 py-1.5 rounded-lg text-sm font-medium transition',
                preset === 'custom' ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}>
              Custom
            </button>
            {preset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="h-8 rounded-lg border border-gray-200 px-2 text-xs" />
                <span className="text-gray-400 text-xs">to</span>
                <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} className="h-8 rounded-lg border border-gray-200 px-2 text-xs" />
              </div>
            )}
          </div>
        </div>

        {/* ═══ DASHBOARD ═══ */}
        {reportType === 'dashboard' && (
          <div className="space-y-5">
            {summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard icon={BarChart3} label="Total Reservations" value={summary.totalReservations} color="orange" />
                <KpiCard icon={Users} label="Total Covers" value={summary.totalCovers} color="blue" />
                <KpiCard icon={CalendarX2} label="Cancellation Rate" value={`${summary.cancellationRate}%`} color="amber" />
                <KpiCard icon={UserX} label="No-Show Rate" value={`${summary.noShowRate}%`} color="red" />
              </div>
            )}
            {summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Avg Party Size" value={summary.avgPartySize} />
                <StatCard label="Completed" value={summary.completedCount} className="text-emerald-600" />
                <StatCard label="Cancelled" value={summary.cancelledCount} className="text-amber-600" />
                <StatCard label="No-Shows" value={summary.noShowCount} className="text-red-600" />
              </div>
            )}
            {summary && (
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-emerald-200 p-4">
                  <p className="text-xs text-emerald-500 mb-1 flex items-center gap-1"><DollarSign size={10} /> Total Revenue</p>
                  <p className="text-2xl font-bold text-emerald-700">{Number(summary.totalRevenue).toLocaleString()} <span className="text-sm font-normal text-emerald-500">EGP</span></p>
                </div>
                <StatCard label="Avg Spend / Cover" value={`${summary.avgSpendPerCover} EGP`} />
                <StatCard label="Confirmed" value={summary.confirmedCount} className="text-blue-600" />
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <ChartCard title="Daily Covers" icon={TrendingUp} iconColor="text-orange-500">
                {dailyCovers && dailyCovers.length > 0 ? (
                  <div>
                    <div className="flex items-end gap-[2px] h-40">
                      {dailyCovers.map((d, i) => (
                        <div key={i} className="flex-1 group relative flex flex-col justify-end items-center">
                          <div className="w-full bg-orange-400 rounded-t-sm hover:bg-orange-500 transition-all min-h-[2px]" style={{ height: `${(d.covers / maxDailyCovers) * 100}%` }} />
                          <div className="absolute -top-8 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10">{d.date}: {d.covers} covers</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1"><span>{dailyCovers[0]?.date}</span><span>{dailyCovers[dailyCovers.length - 1]?.date}</span></div>
                  </div>
                ) : <EmptyChart />}
              </ChartCard>
              <ChartCard title="Hourly Distribution" icon={Clock} iconColor="text-blue-500">
                {hourly && hourly.length > 0 ? (
                  <div className="flex items-end gap-1 h-40">
                    {hourly.map(h => (
                      <div key={h.hour} className="flex-1 group relative flex flex-col justify-end items-center">
                        <div className="w-full bg-blue-400 rounded-t-sm hover:bg-blue-500 transition-all min-h-[2px]" style={{ height: `${(h.covers / maxHourlyCovers) * 100}%` }} />
                        <span className="text-[9px] text-gray-400 mt-1">{h.label.slice(0, 2)}</span>
                        <div className="absolute -top-8 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10">{h.label}: {h.covers} covers</div>
                      </div>
                    ))}
                  </div>
                ) : <EmptyChart />}
              </ChartCard>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <ChartCard title="By Day of Week" icon={Calendar} iconColor="text-violet-500">
                {dayOfWeek && <div className="space-y-2">{dayOfWeek.map(d => (
                  <div key={d.dayIndex} className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 w-8 shrink-0">{d.day.slice(0, 3)}</span>
                    <div className="flex-1 h-6 bg-gray-50 rounded-full overflow-hidden"><div className="h-full bg-violet-400 rounded-full transition-all" style={{ width: `${(d.covers / maxDowCovers) * 100}%` }} /></div>
                    <span className="text-xs font-medium text-gray-700 w-10 text-right">{d.covers}</span>
                  </div>
                ))}</div>}
              </ChartCard>
              <ChartCard title="Booking Sources" icon={PieChart} iconColor="text-emerald-500">
                {summary && sourceTotal > 0 ? (
                  <div className="space-y-3">{[
                    { label: 'Walk-in', value: summary.sourceBreakdown.walkIn, color: 'bg-amber-400' },
                    { label: 'Online', value: summary.sourceBreakdown.online, color: 'bg-blue-400' },
                    { label: 'Phone', value: summary.sourceBreakdown.phone, color: 'bg-emerald-400' },
                    { label: 'Hostess', value: summary.sourceBreakdown.hostess, color: 'bg-orange-400' },
                  ].map(s => (
                    <div key={s.label}>
                      <div className="flex justify-between text-xs mb-1"><span className="text-gray-600">{s.label}</span><span className="font-medium text-gray-900">{s.value} ({Math.round((s.value / sourceTotal) * 100)}%)</span></div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className={cn('h-full rounded-full', s.color)} style={{ width: `${(s.value / sourceTotal) * 100}%` }} /></div>
                    </div>
                  ))}</div>
                ) : <EmptyChart />}
              </ChartCard>
              <ChartCard title="Table Utilization" icon={Armchair} iconColor="text-orange-500">
                {tableUtil && tableUtil.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto">{tableUtil.slice(0, 12).map(t => (
                    <div key={t.tableId} className="flex items-center gap-3">
                      <span className="text-xs font-medium text-gray-700 w-10 shrink-0">{t.tableNumber}</span>
                      <div className="flex-1 h-5 bg-gray-50 rounded-full overflow-hidden"><div className="h-full bg-orange-400 rounded-full" style={{ width: `${(t.bookings / maxTableBookings) * 100}%` }} /></div>
                      <span className="text-[10px] text-gray-500 w-14 text-right shrink-0">{t.bookings}</span>
                    </div>
                  ))}</div>
                ) : <EmptyChart />}
              </ChartCard>
            </div>
          </div>
        )}

        {/* ═══ REVENUE REPORT ═══ */}
        {reportType === 'revenue' && advRevenue && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <KpiCard icon={DollarSign} label="Total Revenue" value={`${Number(advRevenue.totalRevenue).toLocaleString()} EGP`} color="orange" />
              <StatCard label="Reservations" value={advRevenue.totalReservations} />
              <StatCard label="Total Covers" value={advRevenue.totalCovers} />
              <StatCard label="Avg / Cover" value={`${advRevenue.avgPerCover} EGP`} />
              <StatCard label="Avg / Reservation" value={`${advRevenue.avgPerReservation} EGP`} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <ChartCard title="Revenue by Source" icon={PieChart} iconColor="text-emerald-500">
                <div className="space-y-2">{advRevenue.bySource.map(s => (
                  <div key={s.source} className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{s.source}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400">{s.count} res · {s.covers} covers</span>
                      <span className="font-semibold text-gray-900">{Number(s.revenue).toLocaleString()} EGP</span>
                    </div>
                  </div>
                ))}</div>
              </ChartCard>
              <ChartCard title="Revenue by Type" icon={FileText} iconColor="text-blue-500">
                <div className="space-y-2">{advRevenue.byType.map(t => (
                  <div key={t.type} className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">{t.type}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400">{t.count} res · {t.covers} covers</span>
                      <span className="font-semibold text-gray-900">{Number(t.revenue).toLocaleString()} EGP</span>
                    </div>
                  </div>
                ))}</div>
              </ChartCard>
            </div>
            {advRevenue.dailyRevenue.length > 0 && (
              <ChartCard title="Daily Revenue" icon={TrendingUp} iconColor="text-orange-500">
                {(() => { const maxRev = Math.max(...advRevenue.dailyRevenue.map(d => d.revenue), 1); return (
                  <div>
                    <div className="flex items-end gap-[2px] h-40">
                      {advRevenue.dailyRevenue.map((d, i) => (
                        <div key={i} className="flex-1 group relative flex flex-col justify-end items-center">
                          <div className="w-full bg-emerald-400 rounded-t-sm hover:bg-emerald-500 transition-all min-h-[2px]" style={{ height: `${(d.revenue / maxRev) * 100}%` }} />
                          <div className="absolute -top-8 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10">{d.date}: {Number(d.revenue).toLocaleString()} EGP</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1"><span>{advRevenue.dailyRevenue[0]?.date}</span><span>{advRevenue.dailyRevenue[advRevenue.dailyRevenue.length - 1]?.date}</span></div>
                  </div>
                )})()}
              </ChartCard>
            )}
            <div className="flex gap-2">
              <button onClick={() => downloadServerCSV('reservations')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition"><Download size={12} /> Export Reservations CSV</button>
            </div>
          </div>
        )}

        {/* ═══ TOP GUESTS ═══ */}
        {reportType === 'top-guests' && (
          <ChartCard title="Top Guests (by Visits)" icon={Crown} iconColor="text-amber-500">
            {topGuests && topGuests.length > 0 ? (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">#</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Guest</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">VIP</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Visits</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Covers</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">{topGuests.map((g, i) => (
                  <tr key={g.guestId} className="hover:bg-gray-50/50">
                    <td className="py-2.5 px-3"><RankBadge rank={i} /></td>
                    <td className="py-2.5 px-3"><p className="font-medium text-gray-900">{g.name}</p>{g.phone && <p className="text-[11px] text-gray-400">{g.phone}</p>}</td>
                    <td className="py-2.5 px-3">{g.vipStatus !== 'None' && <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">{g.vipStatus}</span>}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-gray-900">{g.visits}</td>
                    <td className="py-2.5 px-3 text-right text-gray-600">{g.totalCovers}</td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <EmptyChart />}
          </ChartCard>
        )}

        {/* ═══ TOP SPENDERS ═══ */}
        {reportType === 'top-spenders' && (
          <div className="space-y-4">
            <ChartCard title="Top Spenders" icon={DollarSign} iconColor="text-emerald-500">
              {topSpenders && topSpenders.length > 0 ? (
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-gray-100">
                    <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">#</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Guest</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">VIP</th>
                    <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Spent</th>
                    <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Visits</th>
                  </tr></thead>
                  <tbody className="divide-y divide-gray-50">{topSpenders.map((s, i) => (
                    <tr key={s.guestId} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3"><RankBadge rank={i} color="emerald" /></td>
                      <td className="py-2.5 px-3"><p className="font-medium text-gray-900">{s.name}</p>{s.phone && <p className="text-[11px] text-gray-400">{s.phone}</p>}</td>
                      <td className="py-2.5 px-3">{s.vipStatus !== 'None' && <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full"><Star size={8} className="inline mr-0.5" />{s.vipStatus}</span>}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">{Number(s.totalSpent).toLocaleString()} EGP</td>
                      <td className="py-2.5 px-3 text-right text-gray-600">{s.visits}</td>
                    </tr>
                  ))}</tbody>
                </table>
              ) : <EmptyChart />}
            </ChartCard>
            <button onClick={() => downloadServerCSV('top-spenders')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition"><Download size={12} /> Export CSV</button>
          </div>
        )}

        {/* ═══ WALKINS VS RESERVED ═══ */}
        {reportType === 'walkins-vs-reserved' && (
          <div className="space-y-5">
            {attendedData && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard icon={CheckCircle2} label="Total Attended" value={attendedData.totalAttended} color="orange" />
                <StatCard label="Walk-in Attended" value={`${attendedData.walkinAttended} (${attendedData.walkinCovers} covers)`} />
                <StatCard label="Reserved Attended" value={`${attendedData.reservedAttended} (${attendedData.reservedCovers} covers)`} />
                <StatCard label="No Shows" value={attendedData.noShows} className="text-red-600" />
              </div>
            )}
            <ChartCard title="Daily Walk-ins vs Reserved" icon={Footprints} iconColor="text-purple-500">
              {walkinsData && walkinsData.length > 0 ? (
                <div className="space-y-1">
                  {walkinsData.map(d => {
                    const total = d.walkins + d.reserved
                    return total > 0 ? (
                      <div key={d.date} className="flex items-center gap-3">
                        <span className="text-[10px] text-gray-400 w-20 shrink-0">{d.date}</span>
                        <div className="flex-1 h-5 flex rounded-full overflow-hidden bg-gray-50">
                          <div className="h-full bg-amber-400" style={{ width: `${(d.walkins / total) * 100}%` }} />
                          <div className="h-full bg-blue-400" style={{ width: `${(d.reserved / total) * 100}%` }} />
                        </div>
                        <span className="text-[10px] text-gray-500 w-16 text-right shrink-0">{d.walkins}W / {d.reserved}R</span>
                      </div>
                    ) : null
                  })}
                  <div className="flex gap-4 mt-2 text-[10px]">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-400" /> Walk-in</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-400" /> Reserved</span>
                  </div>
                </div>
              ) : <EmptyChart />}
            </ChartCard>
          </div>
        )}

        {/* ═══ NEW CUSTOMERS ═══ */}
        {reportType === 'new-customers' && (
          <ChartCard title="New Customers Per Month" icon={UserPlus} iconColor="text-teal-500">
            {newCustomers && newCustomers.length > 0 ? (() => {
              const maxCount = Math.max(...newCustomers.map(c => c.count), 1)
              return (
                <div>
                  <div className="flex items-end gap-2 h-48">
                    {newCustomers.map((c, i) => (
                      <div key={i} className="flex-1 group relative flex flex-col justify-end items-center">
                        <div className="w-full bg-teal-400 rounded-t-sm hover:bg-teal-500 transition-all min-h-[2px]" style={{ height: `${(c.count / maxCount) * 100}%` }} />
                        <span className="text-[9px] text-gray-400 mt-1 truncate max-w-full">{c.label}</span>
                        <div className="absolute -top-8 hidden group-hover:block bg-gray-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10">{c.label}: {c.count} new customers</div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })() : <EmptyChart />}
          </ChartCard>
        )}

        {/* ═══ REGULAR VS NEW ═══ */}
        {reportType === 'regular-vs-new' && (
          <ChartCard title="Returning vs New Guests Per Month" icon={ArrowUpDown} iconColor="text-violet-500">
            {regularVsNew && regularVsNew.length > 0 ? (
              <div className="space-y-2">
                {regularVsNew.map(m => {
                  const total = m.totalGuests || 1
                  return (
                    <div key={m.label} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-16 shrink-0">{m.label}</span>
                      <div className="flex-1 h-6 flex rounded-full overflow-hidden bg-gray-50">
                        <div className="h-full bg-teal-400" style={{ width: `${(m.newGuests / total) * 100}%` }} />
                        <div className="h-full bg-violet-400" style={{ width: `${(m.returningGuests / total) * 100}%` }} />
                      </div>
                      <span className="text-[10px] text-gray-500 w-24 text-right shrink-0">{m.newGuests} new / {m.returningGuests} return</span>
                    </div>
                  )
                })}
                <div className="flex gap-4 mt-2 text-[10px]">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-teal-400" /> New</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-violet-400" /> Returning</span>
                </div>
              </div>
            ) : <EmptyChart />}
          </ChartCard>
        )}

        {/* ═══ MONTHLY VISITS ═══ */}
        {reportType === 'monthly-visits' && (
          <ChartCard title="Monthly Visits & Revenue" icon={Calendar} iconColor="text-orange-500">
            {monthlyVisits && monthlyVisits.length > 0 ? (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Month</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Reservations</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Covers</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Walk-ins</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Online</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Revenue (EGP)</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">{monthlyVisits.map(m => (
                  <tr key={m.label} className="hover:bg-gray-50/50">
                    <td className="py-2.5 px-3 font-medium text-gray-900">{m.label}</td>
                    <td className="py-2.5 px-3 text-right text-gray-700">{m.reservations}</td>
                    <td className="py-2.5 px-3 text-right text-gray-700">{m.covers}</td>
                    <td className="py-2.5 px-3 text-right text-gray-500">{m.walkins}</td>
                    <td className="py-2.5 px-3 text-right text-gray-500">{m.online}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">{Number(m.revenue).toLocaleString()}</td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <EmptyChart />}
          </ChartCard>
        )}

        {/* ═══ ALL CUSTOMERS ═══ */}
        {reportType === 'all-customers' && (
          <div className="space-y-4">
            <ChartCard title="All Customers" icon={Users} iconColor="text-blue-500">
              {allCustomers && allCustomers.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-gray-100">
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Name</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Phone</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">VIP</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Visits</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Spend</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Avg</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">No Show</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50">{allCustomers.map(c => (
                      <tr key={c.id} className="hover:bg-gray-50/50">
                        <td className="py-2 px-3 font-medium text-gray-900">{c.name}</td>
                        <td className="py-2 px-3 text-gray-500 text-xs">{c.phone ?? '–'}</td>
                        <td className="py-2 px-3">{c.vipStatus !== 'None' && <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">{c.vipStatus}</span>}</td>
                        <td className="py-2 px-3 text-right text-gray-700">{c.visitCount}</td>
                        <td className="py-2 px-3 text-right font-medium text-emerald-700">{c.lifetimeSpend != null ? Number(c.lifetimeSpend).toLocaleString() : '–'}</td>
                        <td className="py-2 px-3 text-right text-gray-500">{Number(c.averageSpend).toLocaleString()}</td>
                        <td className="py-2 px-3 text-right text-red-500">{c.noShowCount}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <EmptyChart />}
            </ChartCard>
            <button onClick={() => downloadServerCSV('all-customers')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition"><Download size={12} /> Export All Customers CSV</button>
          </div>
        )}

        {/* ═══ VENUE TOTALS ═══ */}
        {reportType === 'venue-totals' && (
          <ChartCard title="Venue Totals" icon={Building2} iconColor="text-purple-500">
            {venueTotals && venueTotals.length > 0 ? (
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Outlet</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Total</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Checked Out</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Cancelled</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">No Show</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Covers</th>
                  <th className="text-right py-2 px-3 text-xs font-semibold text-gray-500 uppercase">Revenue (EGP)</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">{venueTotals.map(v => (
                  <tr key={v.outletId} className="hover:bg-gray-50/50">
                    <td className="py-2.5 px-3 font-medium text-gray-900">{v.outletName}</td>
                    <td className="py-2.5 px-3 text-right text-gray-700">{v.total}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-600">{v.completed}</td>
                    <td className="py-2.5 px-3 text-right text-amber-600">{v.cancelled}</td>
                    <td className="py-2.5 px-3 text-right text-red-500">{v.noShow}</td>
                    <td className="py-2.5 px-3 text-right text-gray-700">{v.covers}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">{Number(v.revenue).toLocaleString()}</td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <EmptyChart />}
          </ChartCard>
        )}
      </div>
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    orange: 'bg-orange-50 text-orange-600 border-orange-200',
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    amber: 'bg-amber-50 text-amber-600 border-amber-200',
    red: 'bg-red-50 text-red-600 border-red-200',
  }
  return (
    <div className={cn('rounded-xl border p-4 transition-shadow hover:shadow-sm', colors[color] ?? colors.orange)}>
      <div className="flex items-center gap-2 mb-2"><Icon size={16} /><span className="text-xs font-medium opacity-80">{label}</span></div>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  )
}

function StatCard({ label, value, className }: { label: string; value: string | number; className?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={cn('text-2xl font-bold text-gray-900', className)}>{value}</p>
    </div>
  )
}

function ChartCard({ title, icon: Icon, iconColor, children }: { title: string; icon: React.ElementType; iconColor: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-2 mb-4"><Icon size={16} className={iconColor} /><h3 className="text-sm font-semibold text-gray-900">{title}</h3></div>
      {children}
    </div>
  )
}

function EmptyChart() {
  return <p className="text-sm text-gray-400 text-center py-10">No data for this period</p>
}

function RankBadge({ rank, color = 'amber' }: { rank: number; color?: string }) {
  const cls = rank === 0 ? `bg-${color}-100 text-${color}-700` : rank === 1 ? 'bg-gray-100 text-gray-600' : rank === 2 ? 'bg-orange-50 text-orange-600' : 'bg-gray-50 text-gray-400'
  return <span className={cn('inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold', cls)}>{rank + 1}</span>
}
