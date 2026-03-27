/**
 * Reusable Table Pagination Component
 * Features:
 *  - Page size selector (rows per page)
 *  - First / Previous / Page numbers / Next / Last buttons
 *  - Ellipsis for large page counts
 *  - Mobile-friendly (shows simple "X / Y" on small screens)
 *  - "Showing X to Y of Z results" label
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES:
 *   npm install lucide-react react
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - TablePagination (default) — The React component
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   import TablePagination from '@/components/common/TablePagination';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE EXAMPLES:
 *
 *   // 1) Basic paginated table:
 *   import { useState } from 'react';
 *   import TablePagination from '@/components/common/TablePagination';
 *
 *   const [currentPage, setCurrentPage] = useState(1);
 *   const [itemsPerPage, setItemsPerPage] = useState(20);
 *   const totalItems = reservations.length;
 *
 *   // Slice data for current page:
 *   const paginated = reservations.slice(
 *     (currentPage - 1) * itemsPerPage,
 *     currentPage * itemsPerPage
 *   );
 *
 *   // Render table rows from `paginated`, then below the table:
 *   <TablePagination
 *     currentPage={currentPage}
 *     totalItems={totalItems}
 *     itemsPerPage={itemsPerPage}
 *     onPageChange={setCurrentPage}
 *     onItemsPerPageChange={(n) => { setItemsPerPage(n); setCurrentPage(1); }}
 *   />
 *
 *   // 2) Custom page size options:
 *   <TablePagination
 *     currentPage={page}
 *     totalItems={500}
 *     itemsPerPage={perPage}
 *     onPageChange={setPage}
 *     onItemsPerPageChange={setPerPage}
 *     pageSizeOptions={[10, 25, 50, 100]}
 *   />
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * PROPS:
 *   currentPage          (number)               — Current 1-indexed page
 *   totalItems           (number)               — Total number of items across all pages
 *   itemsPerPage         (number)               — Items shown per page
 *   onPageChange         (page: number) => void — Called when user clicks a page button
 *   onItemsPerPageChange (n: number) => void    — Called when user changes page size
 *   pageSizeOptions?     (number[])             — Dropdown options (default: [20, 50, 100])
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (perPage: number) => void;
  pageSizeOptions?: number[];
}

export default function TablePagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  pageSizeOptions = [20, 50, 100],
}: TablePaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Generate page numbers to display
  const getPageNumbers = (): (number | '...')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | '...')[] = [1];

    if (currentPage > 3) {
      pages.push('...');
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push('...');
    }

    if (totalPages > 1) {
      pages.push(totalPages);
    }

    return pages;
  };

  if (totalItems === 0) return null;

  return (
    <div className="bg-gray-50/80 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-3 sm:px-4 py-3">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Showing <span className="font-semibold text-gray-900 dark:text-white">{startItem}</span> to{' '}
          <span className="font-semibold text-gray-900 dark:text-white">{endItem}</span> of{' '}
          <span className="font-semibold text-gray-900 dark:text-white">{totalItems}</span> results
        </p>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4">
          {/* Per-page selector */}
          <div className="flex items-center gap-2">
            <label className="hidden sm:inline text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Rows per page:</label>
            <select
              value={itemsPerPage}
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
              className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent"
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
                className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="First page"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              {/* Previous */}
              <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Page numbers (hidden on mobile) */}
              <div className="hidden sm:flex items-center gap-1">
                {getPageNumbers().map((page, idx) =>
                  page === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-1 text-gray-400 dark:text-gray-500 text-sm">
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      onClick={() => onPageChange(page)}
                      className={`min-w-[32px] h-8 text-sm rounded-lg font-medium transition-colors ${
                        currentPage === page
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {page}
                    </button>
                  )
                )}
              </div>

              {/* Mobile: simple page indicator */}
              <span className="sm:hidden text-sm text-gray-600 dark:text-gray-400 px-2">
                {currentPage} / {totalPages}
              </span>

              {/* Next */}
              <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {/* Last page */}
              <button
                onClick={() => onPageChange(totalPages)}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Last page"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
