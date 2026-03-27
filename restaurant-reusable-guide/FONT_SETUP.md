# Font Setup for Arabic / Unicode PDF Exports

## Why Custom Fonts?

jsPDF's default font (Helvetica) only supports basic Latin characters. To render Arabic, Hebrew, Cyrillic, CJK, or any other Unicode script in PDF exports, you need to embed custom `.ttf` fonts as base64 strings.

## Fonts Used

| Font | Purpose | Download |
|------|---------|----------|
| **Amiri Regular** | Arabic, Hebrew, Persian, Urdu — full RTL support | [Google Fonts](https://fonts.google.com/specimen/Amiri) |
| **Noto Sans Regular** | CJK, Cyrillic, Devanagari, Thai, and general Unicode | [Google Fonts](https://fonts.google.com/noto/specimen/Noto+Sans) |

## How to Generate Base64 Font Files

### Option A: Node.js script

```bash
node -e "
const fs = require('fs');
const font = fs.readFileSync('Amiri-Regular.ttf');
const b64 = font.toString('base64');
fs.writeFileSync(
  'AmiriRegular.ts',
  \`// Auto-generated: \${new Date().toISOString()}\nexport const AmiriRegularBase64 = '\${b64}';\n\`
);
console.log('Done! File size:', (b64.length / 1024).toFixed(0), 'KB');
"
```

Repeat for `NotoSans-Regular.ttf` → `NotoSansRegular.ts`.

### Option B: Online converter

1. Go to https://base64.guru/converter/encode/file
2. Upload your `.ttf` file
3. Copy the base64 output
4. Paste into a `.ts` file:

```typescript
// src/fonts/AmiriRegular.ts
export const AmiriRegularBase64 = '<paste-base64-here>';
```

## File Structure

```
src/fonts/
├── index.ts              # Barrel exports
├── AmiriRegular.ts       # ~560KB base64 string (Arabic font)
└── NotoSansRegular.ts    # ~840KB base64 string (Unicode font)
```

## How It Works in the PDF Export

1. `exportUtils.ts` imports the base64 strings from `fonts/index.ts`
2. On each PDF generation, `loadCustomFonts()` registers them with jsPDF via `addFileToVFS()` + `addFont()`
3. `detectScripts()` scans all data cells to identify which scripts are present
4. `selectFont()` picks the best font: Amiri for Arabic/Hebrew, NotoSans for other Unicode, Helvetica for Latin-only
5. Arabic text is processed through `arabic-reshaper` to fix ligature rendering

## Important Notes

- **Font files are large** (~500-900KB each as base64). They will increase your bundle size.
- Consider **lazy-loading** the PDF export module (the guide's `exportHelpers.ts` already does this via dynamic `import()`).
- If you only need Arabic support, you can skip NotoSans and vice versa.
- The fonts from the invitees project are already in `frontend/src/fonts/` — you can copy `AmiriRegular.ts` and `NotoSansRegular.ts` directly.
