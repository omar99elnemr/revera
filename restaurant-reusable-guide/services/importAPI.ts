/**
 * Import API Service — Frontend API calls for bulk import functionality.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES:
 *   npm install axios
 *   (or use your existing API client / fetch wrapper)
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - importAPI          (object)    — API methods for import operations
 *   - ImportResult       (interface) — TypeScript type for import response
 *   - downloadRejectedCSV (function) — Auto-download rejected rows as CSV
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   import { importAPI, downloadRejectedCSV } from '@/services/importAPI';
 *   import type { ImportResult } from '@/services/importAPI';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE EXAMPLES:
 *
 *   // 1) Download import template:
 *   await importAPI.downloadTemplate();
 *
 *   // 2) Upload contacts file (regular user):
 *   const response = await importAPI.uploadContacts(file);
 *   const { successful, skipped, failed, errors, rejected_rows } = response.data;
 *
 *   // 3) Download admin template:
 *   await importAPI.downloadAdminTemplate();
 *
 *   // 4) Upload contacts file (admin, application-wide):
 *   const response = await importAPI.adminUploadContacts(file);
 *
 *   // 5) Auto-download rejected entries as CSV:
 *   if (response.data.rejected_rows?.length > 0) {
 *     downloadRejectedCSV(response.data.rejected_rows, 'import_rejected');
 *   }
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * BACKEND ENDPOINTS:
 *   GET  /api/import/template        — Download .xlsx template
 *   POST /api/import/contacts        — Upload & import (multipart/form-data)
 *   GET  /api/import/admin/template  — Download admin .xlsx template
 *   POST /api/import/admin/contacts  — Admin upload & import
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Replace with your own Axios instance or fetch wrapper
import api from './api'; // e.g. axios.create({ baseURL: '/api', ... })

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
export interface ImportResult {
  message: string;
  total_rows: number;
  successful: number;
  skipped: number;
  failed: number;
  errors: string[];
  rejected_rows?: Record<string, string>[];
}

// ─────────────────────────────────────────────────────────────
// API Methods
// ─────────────────────────────────────────────────────────────
export const importAPI = {
  /**
   * Download .xlsx template for regular user import.
   * Triggers browser download of 'contacts_import_template.xlsx'.
   */
  downloadTemplate: async () => {
    const response = await api.get('/import/template', {
      responseType: 'blob',
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'contacts_import_template.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  /**
   * Upload contacts file for regular user import.
   * @param file - .xlsx, .xls, or .csv file
   * @returns ImportResult with counts and per-row errors
   */
  uploadContacts: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    return api.post<ImportResult>('/import/contacts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  /**
   * Download .xlsx template for admin-wide import.
   * Triggers browser download of 'admin_contacts_import_template.xlsx'.
   */
  downloadAdminTemplate: async () => {
    const response = await api.get('/import/admin/template', {
      responseType: 'blob',
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'admin_contacts_import_template.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  /**
   * Upload contacts file for admin-wide import.
   * Each row in the file must specify an Inviter_Group column.
   * @param file - .xlsx, .xls, or .csv file
   * @returns ImportResult with counts and per-row errors
   */
  adminUploadContacts: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    return api.post<ImportResult>('/import/admin/contacts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

// ─────────────────────────────────────────────────────────────
// Utility: Download rejected rows as CSV
// ─────────────────────────────────────────────────────────────
/**
 * Auto-download rejected/skipped rows as a CSV file for the user to review.
 * Includes a 'Rejection Reason' column.
 *
 * @param rejectedRows - Array of row objects from ImportResult.rejected_rows
 * @param prefix - Filename prefix (default: 'rejected')
 *
 * Usage:
 *   if (response.data.rejected_rows?.length > 0) {
 *     downloadRejectedCSV(response.data.rejected_rows, 'import_rejected');
 *   }
 */
export const downloadRejectedCSV = (
  rejectedRows: Record<string, string>[],
  prefix = 'rejected'
) => {
  if (!rejectedRows || rejectedRows.length === 0) return;

  // Build CSV — keep 'reason' as the last column
  const keys = Object.keys(rejectedRows[0]).filter(k => k !== 'reason');
  const header = [...keys, 'Rejection Reason'];
  const rows = rejectedRows.map(row =>
    [
      ...keys.map(k => `"${(row[k] || '').replace(/"/g, '""')}"`),
      `"${(row.reason || '').replace(/"/g, '""')}"`,
    ].join(',')
  );

  const csv = [header.join(','), ...rows].join('\n');
  // BOM for Excel UTF-8 support
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${prefix}_entries_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
