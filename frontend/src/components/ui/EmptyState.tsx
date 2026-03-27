import { cn } from '@/lib/utils.ts'
import { Inbox, Users, CalendarDays, ClipboardList, BarChart3, UtensilsCrossed } from 'lucide-react'

type EmptyType = 'reservations' | 'guests' | 'waitlist' | 'reports' | 'tables' | 'generic'

const icons: Record<EmptyType, typeof Inbox> = {
  reservations: CalendarDays,
  guests: Users,
  waitlist: ClipboardList,
  reports: BarChart3,
  tables: UtensilsCrossed,
  generic: Inbox,
}

const defaultMessages: Record<EmptyType, { title: string; description: string }> = {
  reservations: { title: 'No reservations', description: 'Reservations will appear here once created.' },
  guests: { title: 'No guests found', description: 'Add your first guest or adjust your search filters.' },
  waitlist: { title: 'Waitlist is empty', description: 'No guests are currently waiting for a table.' },
  reports: { title: 'No data available', description: 'There is no data for the selected time period.' },
  tables: { title: 'No tables', description: 'Add tables through the floor plan editor.' },
  generic: { title: 'Nothing here yet', description: 'No items to display.' },
}

interface EmptyStateProps {
  type?: EmptyType
  title?: string
  description?: string
  action?: { label: string; onClick: () => void }
  className?: string
}

export function EmptyState({ type = 'generic', title, description, action, className }: EmptyStateProps) {
  const Icon = icons[type]
  const defaults = defaultMessages[type]

  return (
    <div className={cn('flex flex-col items-center justify-center py-16 px-4', className)}>
      <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <Icon size={28} className="text-gray-400" />
      </div>
      <h3 className="text-base font-semibold text-gray-900 mb-1">{title ?? defaults.title}</h3>
      <p className="text-sm text-gray-500 text-center max-w-sm">{description ?? defaults.description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-5 px-5 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
