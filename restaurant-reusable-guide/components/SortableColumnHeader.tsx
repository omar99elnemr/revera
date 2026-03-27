/**
 * Sortable Column Header Component + Generic Sorting Utilities
 * Features:
 *  - Click to toggle asc/desc/unsorted
 *  - Visual arrow indicators (up, down, neutral)
 *  - Generic applySorting() works with any array of objects
 *  - handleSortToggle() manages state transitions
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES:
 *   npm install lucide-react react
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - SortableColumnHeader (default) — The <th> React component
 *   - SortDirection        (type)    — TypeScript type: 'asc' | 'desc'
 *   - applySorting         (named)   — Generic sort function for any object array
 *   - handleSortToggle     (named)   — State toggle helper (wire into onSort)
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   // Import the component + all utilities:
 *   import SortableColumnHeader, { applySorting, handleSortToggle } from '@/components/common/SortableColumnHeader';
 *   import type { SortDirection } from '@/components/common/SortableColumnHeader';
 *
 *   // Or import only the sorting utility (no UI needed):
 *   import { applySorting } from '@/components/common/SortableColumnHeader';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE EXAMPLES:
 *
 *   // 1) Full sortable table setup:
 *   import { useState, useMemo } from 'react';
 *   import SortableColumnHeader, { applySorting, handleSortToggle, SortDirection } from '@/components/common/SortableColumnHeader';
 *
 *   const [sortField, setSortField] = useState<string | null>('reservation_date');
 *   const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
 *
 *   const onSort = (field: string) => {
 *     handleSortToggle(field, sortField, sortDirection, setSortField, setSortDirection);
 *   };
 *
 *   const sorted = useMemo(
 *     () => applySorting(reservations, sortField, sortDirection),
 *     [reservations, sortField, sortDirection]
 *   );
 *
 *   // In your <thead>:
 *   <tr>
 *     <SortableColumnHeader field="guest_name" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
 *       Guest Name
 *     </SortableColumnHeader>
 *     <SortableColumnHeader field="party_size" sortField={sortField} sortDirection={sortDirection} onSort={onSort} align="center">
 *       Party Size
 *     </SortableColumnHeader>
 *     <SortableColumnHeader field="reservation_date" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
 *       Date
 *     </SortableColumnHeader>
 *   </tr>
 *
 *   // 2) Use applySorting standalone (without the component):
 *   import { applySorting } from '@/components/common/SortableColumnHeader';
 *   const sorted = applySorting(myArray, 'name', 'asc');
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * PROPS (SortableColumnHeader):
 *   field          (string)                — Data field key to sort by
 *   sortField      (string | null)         — Currently active sort field
 *   sortDirection  (SortDirection)         — 'asc' or 'desc'
 *   onSort         (field: string) => void — Called when header is clicked
 *   children       (React.ReactNode)       — Column label text
 *   align?         ('left'|'center'|'right') — Text alignment (default: 'left')
 *   className?     (string)               — Additional CSS classes
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';

export type SortDirection = 'asc' | 'desc';

interface SortableColumnHeaderProps {
  field: string;
  sortField: string | null;
  sortDirection: SortDirection;
  onSort: (field: string) => void;
  children: React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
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
  const isActive = sortField === field;

  const alignClass =
    align === 'right' ? 'text-right justify-end' : align === 'center' ? 'text-center justify-center' : 'text-left';

  return (
    <th
      className={`px-2 sm:px-4 py-2 sm:py-3 text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:bg-gray-200/70 dark:hover:bg-gray-600 transition-colors ${alignClass} ${className}`}
      onClick={() => onSort(field)}
    >
      <div className={`flex items-center gap-1.5 ${alignClass}`}>
        {children}
        <span className={`inline-flex ${isActive ? 'text-primary' : 'text-gray-400 dark:text-gray-600'}`}>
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
  );
}

// ---------------------------------------------------------------------------
// Generic sorting utility — works with any Record<string, any>[]
// ---------------------------------------------------------------------------

/**
 * Sort an array of objects by a given field. Returns a new sorted array.
 * Handles strings (case-insensitive) and numbers automatically.
 */
export function applySorting<T extends Record<string, any>>(
  items: T[],
  sortField: string | null,
  sortDirection: SortDirection
): T[] {
  if (!sortField) return items;
  return [...items].sort((a, b) => {
    let aVal = a[sortField] ?? '';
    let bVal = b[sortField] ?? '';

    if (typeof aVal === 'string') aVal = aVal.toLowerCase();
    if (typeof bVal === 'string') bVal = bVal.toLowerCase();

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });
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
    setSortDirection(currentSortDirection === 'asc' ? 'desc' : 'asc');
  } else {
    setSortField(field);
    setSortDirection('asc');
  }
}
