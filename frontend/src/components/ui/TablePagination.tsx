/**
 * Reusable Table Pagination Component
 * Features:
 *  - Page size selector (rows per page)
 *  - First / Previous / Page numbers / Next / Last buttons
 *  - Ellipsis for large page counts
 *  - Mobile-friendly (shows simple "X / Y" on small screens)
 *  - "Showing X to Y of Z results" label
 *
 * Dependencies:
 *   lucide-react (already in project)
 *
 * Usage:
 *   <TablePagination
 *     currentPage={page}
 *     totalItems={total}
 *     itemsPerPage={perPage}
 *     onPageChange={setPage}
 *     onItemsPerPageChange={setPerPage}
 *   />
 */
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

interface TablePaginationProps {
  currentPage: number
  totalItems: number
  itemsPerPage: number
  onPageChange: (page: number) => void
  onItemsPerPageChange: (perPage: number) => void
  pageSizeOptions?: number[]
  className?: string
}

export default function TablePagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  pageSizeOptions = [20, 50, 100],
  className,
}: TablePaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)

  // Generate page numbers to display
  const getPageNumbers = (): (number | '...')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages: (number | '...')[] = [1]

    if (currentPage > 3) {
      pages.push('...')
    }

    const start = Math.max(2, currentPage - 1)
    const end = Math.min(totalPages - 1, currentPage + 1)

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    if (currentPage < totalPages - 2) {
      pages.push('...')
    }

    if (totalPages > 1) {
      pages.push(totalPages)
    }

    return pages
  }

  if (totalItems === 0) return null

  return (
    <div className={cn('bg-zinc-50/80 border-t border-zinc-200 px-3 sm:px-4 py-3', className)}>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-sm text-zinc-500">
          Showing <span className="font-semibold text-zinc-800">{startItem}</span> to{' '}
          <span className="font-semibold text-zinc-800">{endItem}</span> of{' '}
          <span className="font-semibold text-zinc-800">{totalItems}</span> results
        </p>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4">
          {/* Per-page selector */}
          <div className="flex items-center gap-2">
            <label className="hidden sm:inline text-sm text-zinc-500 whitespace-nowrap">Rows per page:</label>
            <select
              value={itemsPerPage}
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
              className="px-2 py-1 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-800 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-400 focus:outline-none"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          {/* Page navigation */}
          {totalPages > 1 && (
            <nav className="flex items-center gap-1">
              {/* First page */}
              <button
                onClick={() => onPageChange(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="First page"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              {/* Previous */}
              <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Page numbers (hidden on mobile) */}
              <div className="hidden sm:flex items-center gap-1">
                {getPageNumbers().map((page, idx) =>
                  page === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-1 text-zinc-400 text-sm">
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      onClick={() => onPageChange(page)}
                      className={cn(
                        'min-w-[32px] h-8 text-sm rounded-lg font-medium transition-colors',
                        currentPage === page
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'text-zinc-600 hover:bg-zinc-100'
                      )}
                    >
                      {page}
                    </button>
                  )
                )}
              </div>

              {/* Mobile: simple page indicator */}
              <span className="sm:hidden text-sm text-zinc-500 px-2">
                {currentPage} / {totalPages}
              </span>

              {/* Next */}
              <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {/* Last page */}
              <button
                onClick={() => onPageChange(totalPages)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Last page"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}

// Named exports for convenience
export { TablePagination }
