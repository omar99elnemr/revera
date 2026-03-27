/**
 * Export helper functions for generating reports in various formats.
 * Supports: Excel (.xlsx) with embedded logos, CSV, clipboard copy, and print.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES (install in your project):
 *   npm install exceljs papaparse date-fns
 *   npm install -D @types/papaparse
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - exportToExcel   (async) — Styled .xlsx with logos, headers, auto-fit
 *   - exportToCSV             — UTF-8 .csv download
 *   - exportToPDF             — PDF with Unicode/Arabic (lazy-loaded)
 *   - copyToClipboard         — Tab-separated text → clipboard
 *   - printTable              — Browser print dialog
 *   - LogoSizingOptions       — TypeScript interface for logo config
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   // Import individual functions:
 *   import { exportToExcel, exportToCSV, exportToPDF, copyToClipboard, printTable } from '@/utils/exportHelpers';
 *
 *   // Import the logo options type:
 *   import type { LogoSizingOptions } from '@/utils/exportHelpers';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE EXAMPLES:
 *
 *   // 1) Excel export with logo:
 *   import { exportToExcel } from '@/utils/exportHelpers';
 *   import { logoBase64 } from '@/utils/logoData';
 *
 *   const data = [{ Name: 'Ali', Phone: '201012345678', Guests: 4 }];
 *   await exportToExcel(data, 'Reservations', 'Daily Report', '', {
 *     logoLeft: logoBase64,
 *   });
 *
 *   // 2) CSV export:
 *   import { exportToCSV } from '@/utils/exportHelpers';
 *   exportToCSV(data, 'Reservations');
 *
 *   // 3) PDF export (with Arabic support, lazy-loaded):
 *   import { exportToPDF } from '@/utils/exportHelpers';
 *   exportToPDF(data, 'Reservations', 'Daily Reservations', 'landscape', {
 *     logoLeft: logoBase64,
 *   });
 *
 *   // 4) Copy to clipboard (tab-separated, pasteable into Excel):
 *   import { copyToClipboard } from '@/utils/exportHelpers';
 *   copyToClipboard(data);
 *
 *   // 5) Print:
 *   import { printTable } from '@/utils/exportHelpers';
 *   printTable();
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import { format } from 'date-fns';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Detect image extension from a data URI or default to png */
const getImageExtension = (dataUri: string): 'png' | 'jpeg' | 'gif' => {
  if (dataUri.includes('image/jpeg') || dataUri.includes('image/jpg')) return 'jpeg';
  if (dataUri.includes('image/gif')) return 'gif';
  return 'png';
};

/** Extract pure base64 payload from a data URI */
const extractBase64 = (dataUri: string): string => {
  return dataUri.startsWith('data:') ? dataUri.split(',')[1] : dataUri;
};

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface LogoSizingOptions {
  /** Base64 data URI for the left logo (e.g. restaurant logo) */
  logoLeft?: string | null;
  /** Base64 data URI for the right logo (e.g. partner / branch logo) */
  logoRight?: string | null;
  /** Logo scale percentage (100 = default size) */
  logoScale?: number;
  /** Extra padding above logos (px) */
  logoPaddingTop?: number;
  /** Extra padding below logos (px) */
  logoPaddingBottom?: number;
}

// ---------------------------------------------------------------------------
// Excel export  —  proper .xlsx with embedded images, styling, Unicode
// ---------------------------------------------------------------------------

/**
 * Export an array of objects to a styled .xlsx file.
 *
 * @param data      - Array of plain objects (keys become column headers)
 * @param filename  - Output filename without extension or date suffix
 * @param sheetName - Worksheet / title text (appears as a dark banner row)
 * @param logoData  - Legacy single-logo param (base64 data URI). Prefer `options.logoLeft`.
 * @param options   - Logo sizing & positioning overrides
 *
 * @example
 *   await exportToExcel(reservations, 'Reservations_Report', 'Reservations', '', {
 *     logoLeft: myLogoBase64,
 *   });
 */
export const exportToExcel = async (
  data: any[],
  filename: string,
  sheetName = 'Report',
  logoData: string = '',
  options?: LogoSizingOptions
) => {
  try {
    if (!data || data.length === 0) throw new Error('No data to export');

    const headers = Object.keys(data[0] || {});

    // Resolve logos: dynamic settings > legacy logoData fallback
    const leftLogo = options?.logoLeft !== undefined ? options.logoLeft : (logoData || null);
    const rightLogo = options?.logoRight !== undefined ? options.logoRight : null;
    const scale = (options?.logoScale ?? 100) / 100;
    const padTop = options?.logoPaddingTop ?? 0;
    const padBottom = options?.logoPaddingBottom ?? 0;

    await _exportToExcelWithExcelJS(data, filename, sheetName, headers, leftLogo, rightLogo, scale, padTop, padBottom);
  } catch (error) {
    console.error('Excel export failed:', error);
    throw new Error('Failed to export to Excel');
  }
};

const _exportToExcelWithExcelJS = async (
  data: any[],
  filename: string,
  sheetName: string,
  headers: string[],
  leftLogo: string | null,
  rightLogo: string | null,
  scale = 1,
  padTop = 0,
  padBottom = 0
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFDDDDDD' } },
    bottom: { style: 'thin', color: { argb: 'FFDDDDDD' } },
    left: { style: 'thin', color: { argb: 'FFDDDDDD' } },
    right: { style: 'thin', color: { argb: 'FFDDDDDD' } },
  };

  let currentRow = 1;

  // --- Row 1: Logo row (light background) ---
  worksheet.mergeCells(currentRow, 1, currentRow, headers.length);
  const logoRow = worksheet.getRow(currentRow);
  logoRow.height = 45;
  logoRow.getCell(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFECF0F1' },
  };

  const logoW = Math.round(130 * scale);
  const logoH = Math.round(38 * scale);
  const rowTopOffset = Math.max(0.1 - padTop / 45, 0);
  logoRow.height = Math.max(45, 45 + padTop + padBottom);

  if (leftLogo) {
    try {
      const leftImageId = workbook.addImage({
        base64: extractBase64(leftLogo),
        extension: getImageExtension(leftLogo),
      });
      worksheet.addImage(leftImageId, {
        tl: { col: 0.15, row: currentRow - 1 + rowTopOffset },
        ext: { width: logoW, height: logoH },
      });
    } catch (e) {
      console.warn('Failed to embed left logo:', e);
    }
  }

  if (rightLogo) {
    try {
      const rightImageId = workbook.addImage({
        base64: extractBase64(rightLogo),
        extension: getImageExtension(rightLogo),
      });
      worksheet.addImage(rightImageId, {
        tl: { col: Math.max(headers.length - 2, 1) + 0.5, row: currentRow - 1 + rowTopOffset },
        ext: { width: logoW, height: logoH },
      });
    } catch (e) {
      console.warn('Failed to embed right logo:', e);
    }
  }
  currentRow++;

  // --- Row 2: Title row (dark background) ---
  worksheet.mergeCells(currentRow, 1, currentRow, headers.length);
  const titleRow = worksheet.getRow(currentRow);
  titleRow.height = 30;
  const titleCell = titleRow.getCell(1);
  titleCell.value = sheetName.toUpperCase();
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' }, name: 'Calibri' };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2C3E50' },
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  currentRow++;

  // --- Row 3: Spacer ---
  worksheet.getRow(currentRow).height = 5;
  currentRow++;

  // --- Row 4: Column headers (blue) ---
  const headerRow = worksheet.getRow(currentRow);
  headerRow.height = 25;
  headers.forEach((header, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = header.toUpperCase().replace(/_/g, ' ');
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10, name: 'Calibri' };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2980B9' },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = thinBorder;
  });
  currentRow++;

  // --- Data rows ---
  data.forEach((item, idx) => {
    const row = worksheet.getRow(currentRow);
    headers.forEach((header, i) => {
      const cell = row.getCell(i + 1);
      cell.value = item[header] ?? '';
      cell.alignment = { vertical: 'middle' };
      cell.border = thinBorder;
      cell.font = { size: 10, name: 'Calibri' };
      if (idx % 2 === 0) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F9FA' },
        };
      }
    });
    currentRow++;
  });

  // --- Auto-fit column widths ---
  headers.forEach((header, i) => {
    let maxLen = header.length;
    data.forEach(row => {
      const val = String(row[header] || '');
      if (val.length > maxLen) maxLen = val.length;
    });
    worksheet.getColumn(i + 1).width = Math.min(Math.max(maxLen + 2, 12), 40);
  });

  // --- Generate and download ---
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const timestamp = format(new Date(), 'yyyy-MM-dd');
  link.download = `${filename}_${timestamp}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

/**
 * Export an array of objects to a .csv file (UTF-8 with BOM for Excel compatibility).
 */
export const exportToCSV = (data: any[], filename: string) => {
  try {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('CSV export failed:', error);
    throw new Error('Failed to export to CSV');
  }
};

// ---------------------------------------------------------------------------
// PDF export  (delegates to the Unicode-aware exportUtils module)
// ---------------------------------------------------------------------------

/**
 * Export to PDF. Lazy-imports the heavy Unicode PDF module so it doesn't
 * bloat the initial bundle.
 */
export const exportToPDF = (
  data: any[],
  filename: string,
  title: string,
  orientation: 'portrait' | 'landscape' = 'landscape',
  options?: LogoSizingOptions
) => {
  import('./exportUtils').then(({ exportToPDF: unicodeExportToPDF }) => {
    unicodeExportToPDF(data, filename, title, orientation, options);
  });
};

// ---------------------------------------------------------------------------
// Clipboard copy
// ---------------------------------------------------------------------------

/**
 * Copy tabular data to clipboard as tab-separated text (pasteable into Excel).
 */
export const copyToClipboard = (data: any[]) => {
  try {
    if (data.length === 0) throw new Error('No data to copy');

    const headers = Object.keys(data[0]).join('\t');
    const rows = data.map(item =>
      Object.values(item).map(val => String(val || '')).join('\t')
    ).join('\n');

    const text = `${headers}\n${rows}`;

    navigator.clipboard.writeText(text).then(() => {
      // success
    }).catch(() => {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    });
  } catch (error) {
    console.error('Copy to clipboard failed:', error);
    throw new Error('Failed to copy to clipboard');
  }
};

// ---------------------------------------------------------------------------
// Print
// ---------------------------------------------------------------------------

/** Trigger browser print dialog with a clean print stylesheet. */
export const printTable = () => {
  window.print();
};
