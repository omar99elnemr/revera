/**
 * Sortable Column Header Component + Generic Sorting Utilities
 * Features:
 *  - Click to toggle asc/desc/unsorted
 *  - Visual arrow indicators (up, down, neutral)
 *  - Generic applySorting() works with any array of objects
 *  - handleSortToggle() manages state transitions
 *
 * Dependencies:
 *   lucide-react (already in project)
 *
 * Usage:
 *   // In your table header:
 *   <SortableColumnHeader
 *     field="guest_name"
 *     sortField={sortField}
 *     sortDirection={sortDirection}
 *     onSort={(f) => handleSortToggle(f, sortField, sortDirection, setSortField, setSortDirection)}
 *   >
 *     Guest Name
 *   </SortableColumnHeader>
 *
 *   // In your data rendering:
 *   const sorted = applySorting(reservations, sortField, sortDirection);
 *   const paginated = sorted.slice((page - 1) * perPage, page * perPage);
 */
import type { ReactNode } from 'react'
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

export type SortDirection = 'asc' | 'desc'

interface SortableColumnHeaderProps {
  field: string
  sortField: string | null
  sortDirection: SortDirection
  onSort: (field: string) => void
  children: ReactNode
  align?: 'left' | 'center' | 'right'
  className?: string
}

export default function SortableColumnHeader({
  field,
  sortField,
  sortDirection,
  onSort,
  children,
  align = 'left',
  className = '',
}: SortableColumnHeaderProps) {
  const isActive = sortField === field

  const alignClass =
    align === 'right' ? 'text-right justify-end' : align === 'center' ? 'text-center justify-center' : 'text-left'

  return (
    <th
      className={cn(
        'px-2 sm:px-4 py-2 sm:py-3 text-xs font-semibold uppercase tracking-wider cursor-pointer select-none transition-colors',
        'text-zinc-500 hover:bg-zinc-100/70',
        alignClass,
        className
      )}
      onClick={() => onSort(field)}
    >
      <div className={cn('flex items-center gap-1.5', alignClass)}>
        {children}
        <span className={cn('inline-flex', isActive ? 'text-orange-500' : 'text-zinc-300')}>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="w-3.5 h-3.5" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5" />
            )
          ) : (
            <ArrowUpDown className="w-3.5 h-3.5" />
          )}
        </span>
      </div>
    </th>
  )
}

// ---------------------------------------------------------------------------
// Generic sorting utility — works with any Record<string, any>[]
// ---------------------------------------------------------------------------

/**
 * Sort an array of objects by a given field. Returns a new sorted array.
 * Handles strings (case-insensitive) and numbers automatically.
 */
export function applySorting<T extends Record<string, unknown>>(
  items: T[],
  sortField: string | null,
  sortDirection: SortDirection
): T[] {
  if (!sortField) return items
  return [...items].sort((a, b) => {
    let aVal = a[sortField] ?? ''
    let bVal = b[sortField] ?? ''

    if (typeof aVal === 'string') aVal = aVal.toLowerCase()
    if (typeof bVal === 'string') bVal = bVal.toLowerCase()

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
    return 0
  })
}

// ---------------------------------------------------------------------------
// Sort toggle handler — call from onSort callback
// ---------------------------------------------------------------------------

/**
 * Toggle sort direction or change sort field.
 * Wire this into your component's onSort handler.
 */
export function handleSortToggle(
  field: string,
  currentSortField: string | null,
  currentSortDirection: SortDirection,
  setSortField: (field: string | null) => void,
  setSortDirection: (dir: SortDirection) => void
) {
  if (currentSortField === field) {
    setSortDirection(currentSortDirection === 'asc' ? 'desc' : 'asc')
  } else {
    setSortField(field)
    setSortDirection('asc')
  }
}

// Named export for convenience
export { SortableColumnHeader }
