/**
 * Restaurant Logo — Base64 Data URI
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES: None
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - logoBase64 (string) — Base64 data URI of your restaurant's logo
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   import { logoBase64 } from '@/utils/logoData';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE EXAMPLES:
 *
 *   // 1) Pass to Excel export:
 *   import { exportToExcel } from '@/utils/exportHelpers';
 *   import { logoBase64 } from '@/utils/logoData';
 *   await exportToExcel(data, 'Report', 'Reservations', '', { logoLeft: logoBase64 });
 *
 *   // 2) Pass to PDF export:
 *   import { exportToPDF } from '@/utils/exportHelpers';
 *   import { logoBase64 } from '@/utils/logoData';
 *   exportToPDF(data, 'Report', 'Daily Reservations', 'landscape', { logoLeft: logoBase64 });
 *
 *   // 3) Use as an <img> src in React:
 *   import { logoBase64 } from '@/utils/logoData';
 *   <img src={logoBase64} alt="Logo" className="h-10" />
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO GENERATE:
 *   Convert your PNG/JPG logo to base64 using Node.js:
 *     const fs = require('fs');
 *     const data = fs.readFileSync('logo.png');
 *     console.log('data:image/png;base64,' + data.toString('base64'));
 *
 *   Or use an online converter: https://base64.guru/converter/encode/image
 *   Paste the full data URI (including 'data:image/png;base64,...') below.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */
export const logoBase64 = '';
