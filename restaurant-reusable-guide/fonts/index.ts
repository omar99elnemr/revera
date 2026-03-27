/**
 * Font Barrel Exports for Unicode PDF Support
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES: None (font files are base64 strings, no npm packages needed)
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - AmiriRegularBase64    (string) — Arabic/Hebrew/RTL font (~560KB base64)
 *   - NotoSansRegularBase64 (string) — CJK/Cyrillic/Thai/Unicode font (~840KB base64)
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   // Import both fonts (used internally by exportUtils.ts):
 *   import { AmiriRegularBase64, NotoSansRegularBase64 } from '@/fonts';
 *
 *   // Import only the Arabic font:
 *   import { AmiriRegularBase64 } from '@/fonts';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE:
 *   These are imported automatically by utils/exportUtils.ts.
 *   You typically do NOT need to import them directly.
 *   See FONT_SETUP.md for how to generate font files.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * SETUP:
 *   1. Download Amiri-Regular.ttf from https://fonts.google.com/specimen/Amiri
 *   2. Download NotoSans-Regular.ttf from https://fonts.google.com/noto/specimen/Noto+Sans
 *   3. Convert each .ttf to base64 (see FONT_SETUP.md)
 *   4. Save as AmiriRegular.ts and NotoSansRegular.ts in this folder
 *   5. OR copy them from the invitees project: frontend/src/fonts/
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Import actual font files
export { AmiriRegularBase64 } from './AmiriRegular';
export { NotoSansRegularBase64 } from './NotoSansRegular';

// Add more fonts as needed
// export const HebrewFontBase64 = '';
// export const ChineseFontBase64 = '';
