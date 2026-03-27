/**
 * Universal PDF Export with Full Unicode Support
 * Supports: Arabic, Hebrew, Chinese, Cyrillic, and all Unicode scripts.
 * Embeds logos on every page (top-left and top-right).
 *
 * Dependencies:
 *   npm install jspdf jspdf-autotable arabic-reshaper
 *
 * Font setup:
 *   Place base64-encoded .ttf files in  src/fonts/  — see FONT_SETUP.md
 *   - Amiri        → Arabic / Hebrew / RTL
 *   - Noto Sans    → CJK / Cyrillic / Devanagari / Thai / general Unicode
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import ArabicReshaper from 'arabic-reshaper';

// Fonts — replace with your own base64 exports (see FONT_SETUP.md)
import { AmiriRegularBase64, NotoSansRegularBase64 } from '@/fonts';

// Fallback logo — replace with your restaurant's logo
import { logoBase64 } from '@/utils/logoData';

// ---------------------------------------------------------------------------
// SVG → PNG converter (browser Canvas)
// jsPDF addImage only supports raster formats (PNG / JPEG / GIF).
// If the logo is an SVG data URI, we rasterise it at 2x resolution
// via an off-screen <canvas>.
// ---------------------------------------------------------------------------

const svgToPngDataUri = (svgDataUri: string, width = 256, height = 256): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!svgDataUri || !svgDataUri.startsWith('data:image/svg')) {
      resolve(svgDataUri); // already raster or empty — pass through
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(svgDataUri); return; }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed to load SVG for PNG conversion'));
    img.src = svgDataUri;
  });
};

// ---------------------------------------------------------------------------
// Script / language detection
// ---------------------------------------------------------------------------

interface ScriptDetection {
  hasArabic: boolean;
  hasHebrew: boolean;
  hasChinese: boolean;
  hasJapanese: boolean;
  hasKorean: boolean;
  hasCyrillic: boolean;
  hasDevanagari: boolean;
  hasThai: boolean;
  hasUnicode: boolean;
}

const detectScripts = (data: Record<string, unknown>[]): ScriptDetection => {
  const scripts: ScriptDetection = {
    hasArabic: false,
    hasHebrew: false,
    hasChinese: false,
    hasJapanese: false,
    hasKorean: false,
    hasCyrillic: false,
    hasDevanagari: false,
    hasThai: false,
    hasUnicode: false,
  };

  data.forEach(item => {
    Object.values(item).forEach(val => {
      if (typeof val !== 'string') return;
      if (/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(val)) {
        scripts.hasArabic = true;
        scripts.hasUnicode = true;
      }
      if (/[\u0590-\u05FF]/.test(val)) {
        scripts.hasHebrew = true;
        scripts.hasUnicode = true;
      }
      if (/[\u4E00-\u9FFF]/.test(val)) {
        scripts.hasChinese = true;
        scripts.hasUnicode = true;
      }
      if (/[\u3040-\u309F\u30A0-\u30FF]/.test(val)) {
        scripts.hasJapanese = true;
        scripts.hasUnicode = true;
      }
      if (/[\uAC00-\uD7AF]/.test(val)) {
        scripts.hasKorean = true;
        scripts.hasUnicode = true;
      }
      if (/[\u0400-\u04FF]/.test(val)) {
        scripts.hasCyrillic = true;
        scripts.hasUnicode = true;
      }
      if (/[\u0900-\u097F]/.test(val)) {
        scripts.hasDevanagari = true;
        scripts.hasUnicode = true;
      }
      if (/[\u0E00-\u0E7F]/.test(val)) {
        scripts.hasThai = true;
        scripts.hasUnicode = true;
      }
      if (/[^\x00-\x7F]/.test(val)) {
        scripts.hasUnicode = true;
      }
    });
  });

  return scripts;
};

// ---------------------------------------------------------------------------
// Font management
// ---------------------------------------------------------------------------

/** Register custom fonts on a jsPDF instance (must be called per-instance). */
const loadCustomFonts = (doc: jsPDF): void => {
  try {
    if (AmiriRegularBase64 && typeof AmiriRegularBase64 === 'string' && AmiriRegularBase64.length > 100) {
      doc.addFileToVFS('Amiri-Regular.ttf', AmiriRegularBase64);
      doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
    }
    if (NotoSansRegularBase64 && typeof NotoSansRegularBase64 === 'string' && NotoSansRegularBase64.length > 100) {
      doc.addFileToVFS('NotoSans-Regular.ttf', NotoSansRegularBase64);
      doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
    }
  } catch (error) {
    console.error('Failed to load custom fonts:', (error as Error).message);
  }
};

/** Pick the best font family for the detected scripts. */
const selectFont = (scripts: ScriptDetection): string => {
  if (scripts.hasArabic || scripts.hasHebrew) {
    return AmiriRegularBase64 && typeof AmiriRegularBase64 === 'string' && AmiriRegularBase64.length > 100 ? 'Amiri' : 'helvetica';
  }
  if (scripts.hasUnicode) {
    return NotoSansRegularBase64 && typeof NotoSansRegularBase64 === 'string' && NotoSansRegularBase64.length > 100 ? 'NotoSans' : 'helvetica';
  }
  return 'helvetica';
};

/**
 * Process text for PDF: shape Arabic characters using arabic-reshaper
 * so that ligatures and letter forms render correctly in jsPDF.
 */
const processTextForPDF = (text: unknown): string => {
  if (text === null || text === undefined) return '';
  const str = String(text);
  if (!str) return '';

  const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(str);
  if (!hasArabic) return str;

  try {
    return ArabicReshaper.convertArabic(str);
  } catch {
    return str;
  }
};

// ---------------------------------------------------------------------------
// PDF export  —  full Unicode, Arabic reshaping, dual logos, auto-table
// ---------------------------------------------------------------------------

/**
 * Export an array of objects to a professional PDF.
 *
 * Features:
 *  - Auto-detects Arabic / Hebrew / CJK and picks the right font
 *  - Reshapes Arabic text so ligatures display correctly
 *  - Right-aligns Arabic cells automatically
 *  - Embeds left + right logos on every page
 *  - Proportionally sizes columns to fill the page
 *  - Alternating row stripes, page numbers in footer
 */
export const exportToPDF = async (
  data: Record<string, unknown>[],
  filename: string,
  title: string,
  orientation: 'portrait' | 'landscape' = 'landscape',
  options?: { logoLeft?: string | null; logoRight?: string | null; logoScale?: number; logoPaddingTop?: number; logoPaddingBottom?: number }
): Promise<void> => {
  try {
    if (!data || data.length === 0) throw new Error('No data to export');

    // Resolve logos — convert SVG to PNG if needed
    let leftLogo = options?.logoLeft !== undefined ? options.logoLeft : logoBase64;
    let rightLogo = options?.logoRight !== undefined ? options.logoRight : null;
    
    if (leftLogo) leftLogo = await svgToPngDataUri(leftLogo).catch(() => leftLogo);
    if (rightLogo) rightLogo = await svgToPngDataUri(rightLogo).catch(() => rightLogo);
    const pdfScale = (options?.logoScale ?? 100) / 100;
    const pdfLogoW = Math.round(25 * pdfScale);
    const pdfLogoH = Math.round(12 * pdfScale);
    const pdfPadTop = (options?.logoPaddingTop ?? 0) * 0.26; // px → mm approx

    // Detect scripts
    const scripts = detectScripts(data);

    // Create PDF
    const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4', compress: true });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Load fonts
    loadCustomFonts(doc);
    const fontFamily = selectFont(scripts);

    // Title
    doc.setFontSize(18);
    doc.setFont(fontFamily, fontFamily === 'Amiri' || fontFamily === 'NotoSans' ? 'normal' : 'bold');
    doc.text(title, pageWidth / 2, 16, { align: 'center' });

    // Generation date
    doc.setFontSize(9);
    doc.setFont(fontFamily, 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated: ${format(new Date(), 'MMM dd, yyyy h:mm a')}`, pageWidth / 2, 22, { align: 'center' });
    doc.setTextColor(0, 0, 0);

    // Prepare table
    const columns = Object.keys(data[0]);
    const processedColumns = columns.map(col => processTextForPDF(col));
    const tableData = data.map(item =>
      columns.map(col => {
        const val = item[col];
        if (val === null || val === undefined) return '—';
        if (typeof val === 'boolean') return val ? 'Yes' : 'No';
        if (typeof val === 'number') return String(val);
        return processTextForPDF(val);
      })
    );

    // Column width calculation — fill the full page
    const availableWidth = pageWidth - 28;
    const columnCount = columns.length;
    const columnWeights = columns.map((col) => {
      const headerLen = col.length;
      const maxDataLen = Math.max(...data.slice(0, 50).map(item => {
        const val = String(item[col] || '');
        return val.length;
      }), 1);
      const raw = Math.max(headerLen, maxDataLen);
      if (raw <= 2) return 2;
      if (raw <= 6) return raw;
      if (raw > 30) return 20;
      return raw;
    });
    const totalWeight = columnWeights.reduce((sum, w) => sum + w, 0);
    const minCellWidth = columnCount > 14 ? 6 : columnCount > 10 ? 8 : 12;
    const rawWidths = columnWeights.map(w =>
      Math.max((w / totalWeight) * availableWidth, minCellWidth)
    );
    const rawSum = rawWidths.reduce((s, w) => s + w, 0);
    const adjustedWidths = rawWidths.map(w => (w / rawSum) * availableWidth);

    // Font sizing
    const manyColumns = columnCount > 12;
    const baseFontSize = scripts.hasChinese ? 6 : manyColumns ? 6 : (scripts.hasArabic || scripts.hasCyrillic ? 7 : 7);
    const headerFontSize = baseFontSize + (manyColumns ? 0.5 : 1);
    const cellPadding = manyColumns ? 1.5 : (scripts.hasArabic || scripts.hasCyrillic || scripts.hasChinese) ? 3 : 2;
    const minCellHeight = manyColumns ? 5 : (scripts.hasArabic || scripts.hasCyrillic || scripts.hasChinese) ? 8 : 7;
    const selectedFont = selectFont(scripts);

    // Generate auto-table
    autoTable(doc, {
      head: [processedColumns],
      body: tableData,
      startY: 28,
      theme: 'striped',
      styles: {
        overflow: 'linebreak',
        cellWidth: 'wrap',
        minCellHeight,
        font: selectedFont,
        textColor: [0, 0, 0],
      },
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: headerFontSize,
        halign: 'left',
        cellPadding,
      },
      bodyStyles: {
        fontSize: baseFontSize,
        cellPadding,
        lineColor: [220, 220, 220],
        overflow: 'linebreak',
      },
      didParseCell: (hookData) => {
        // Auto right-align Arabic cells
        const raw = (hookData.cell && (hookData.cell.raw as string)) ?? '';
        const textArr = (hookData.cell && (hookData.cell.text as string[])) ?? [];
        const text = Array.isArray(textArr) ? textArr.join(' ') : String(textArr ?? '');
        const candidate = String(raw || text || '');
        if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(candidate)) {
          hookData.cell.styles.halign = 'right';
        }
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: adjustedWidths.reduce((acc, width, index) => {
        acc[index] = { cellWidth: width };
        return acc;
      }, {} as Record<number, { cellWidth: number }>),
      margin: { top: 28, right: 14, bottom: 20, left: 14 },
      didDrawPage: (_hookData) => {
        // Left logo on every page
        if (leftLogo) {
          try {
            doc.addImage(leftLogo, 'PNG', 14, 8 - pdfPadTop, pdfLogoW, pdfLogoH);
          } catch { /* ignore on subsequent pages */ }
        }
        // Right logo on every page
        if (rightLogo) {
          try {
            doc.addImage(rightLogo, 'PNG', pageWidth - 14 - pdfLogoW, 8 - pdfPadTop, pdfLogoW, pdfLogoH);
          } catch { /* ignore */ }
        }
        // Footer page number
        doc.setFontSize(8);
        doc.setFont(fontFamily, 'normal');
        doc.setTextColor(150, 150, 150);
        const pageNum = (doc as unknown as { internal: { getNumberOfPages(): number } }).internal.getNumberOfPages();
        doc.text(`Page ${pageNum}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
        doc.setTextColor(0, 0, 0);
      },
    });

    // Save
    const timestamp = format(new Date(), 'yyyy-MM-dd');
    doc.save(`${filename}_${timestamp}.pdf`);
  } catch (error) {
    console.error('PDF export failed:', error);
    throw new Error(`Failed to export to PDF: ${(error as Error).message}`);
  }
};
