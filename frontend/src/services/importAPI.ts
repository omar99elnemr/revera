/**
 * Import API Service — Frontend API calls for bulk guest import.
 *
 * Adapted for Reserva's .NET backend (C# + ASP.NET Core).
 * The backend endpoints do NOT exist yet — when you build them,
 * register these routes:
 *   GET  /api/import/template        — Download .xlsx template
 *   POST /api/import/contacts        — Upload & import (multipart/form-data)
 *   GET  /api/import/admin/template  — Download admin template
 *   POST /api/import/admin/contacts  — Admin upload & import
 */

import api from '@/lib/api.ts'

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
export interface ImportResult {
  message: string
  total_rows: number
  successful: number
  skipped: number
  failed: number
  errors: string[]
  rejected_rows?: Record<string, string>[]
}

// ─────────────────────────────────────────────────────────────
// API Methods
// ─────────────────────────────────────────────────────────────
export const importAPI = {
  /** Download .xlsx template for regular user import. */
  downloadTemplate: async () => {
    const response = await api.get('/import/template', { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'guests_import_template.xlsx')
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },

  /** Upload contacts file for regular user import. */
  uploadContacts: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<ImportResult>('/import/contacts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  /** Download .xlsx template for admin-wide import. */
  downloadAdminTemplate: async () => {
    const response = await api.get('/import/admin/template', { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'admin_guests_import_template.xlsx')
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },

  /** Upload contacts file for admin-wide import. */
  adminUploadContacts: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<ImportResult>('/import/admin/contacts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

// ─────────────────────────────────────────────────────────────
// Utility: Download rejected rows as CSV
// ─────────────────────────────────────────────────────────────
export const downloadRejectedCSV = (
  rejectedRows: Record<string, string>[],
  prefix = 'rejected'
) => {
  if (!rejectedRows || rejectedRows.length === 0) return

  const keys = Object.keys(rejectedRows[0]).filter(k => k !== 'reason')
  const header = [...keys, 'Rejection Reason']
  const rows = rejectedRows.map(row =>
    [
      ...keys.map(k => `"${(row[k] || '').replace(/"/g, '""')}"`),
      `"${(row.reason || '').replace(/"/g, '""')}"`,
    ].join(',')
  )

  const csv = [header.join(','), ...rows].join('\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${prefix}_entries_${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
