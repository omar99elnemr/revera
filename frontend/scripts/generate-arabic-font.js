/**
 * Download Amiri Arabic font from GitHub and generate base64 TypeScript file.
 * Run: node scripts/generate-arabic-font.js
 */
import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// GitHub raw URL for Amiri Regular TTF
const FONT_URL = 'https://github.com/google/fonts/blob/main/ofl/amiri/Amiri-Regular.ttf?raw=true';
const OUTPUT_DIR = path.join(__dirname, '..', 'src', 'fonts');

function download(url, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects <= 0) { reject(new Error('Too many redirects')); return; }
    
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      headers: { 'User-Agent': 'Mozilla/5.0 (Node.js font downloader)' }
    };

    https.get(options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        console.log(`   Redirect ${res.statusCode} -> ${res.headers.location.substring(0, 80)}...`);
        download(res.headers.location, maxRedirects - 1).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode} from ${urlObj.hostname}`));
        return;
      }
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  console.log('📥 Downloading Amiri Regular font from GitHub...');
  
  try {
    const fontBuffer = await download(FONT_URL);
    
    // Verify it's actually a TTF (starts with 0x00010000 or 'true')
    const sig = fontBuffer.readUInt32BE(0);
    if (sig !== 0x00010000 && sig !== 0x74727565) {
      console.error(`❌ Downloaded file is not a valid TTF (signature: 0x${sig.toString(16)})`);
      console.error(`   First 100 bytes: ${fontBuffer.slice(0, 100).toString('utf-8').substring(0, 100)}`);
      process.exit(1);
    }
    
    const b64 = fontBuffer.toString('base64');
    
    console.log(`   Downloaded: ${(fontBuffer.length / 1024).toFixed(0)} KB`);
    console.log(`   Base64 size: ${(b64.length / 1024).toFixed(0)} KB`);
    
    // Write AmiriRegular.ts
    const amiriPath = path.join(OUTPUT_DIR, 'AmiriRegular.ts');
    fs.writeFileSync(amiriPath, `// Auto-generated: ${new Date().toISOString()}\n// Amiri Regular — Arabic/RTL font for PDF exports\n// Source: Google Fonts (https://fonts.google.com/specimen/Amiri)\nexport const AmiriRegularBase64 = '${b64}';\n`);
    
    console.log(`✅ Written to src/fonts/AmiriRegular.ts`);
    
    // Update index.ts to import from the new file
    const indexPath = path.join(OUTPUT_DIR, 'index.ts');
    const indexContent = `// Font exports for Unicode PDF support
// See FONT_SETUP.md in restaurant-reusable-guide for details

export { AmiriRegularBase64 } from './AmiriRegular';

// NotoSans — placeholder until needed for CJK / Cyrillic / Devanagari / Thai
export const NotoSansRegularBase64: string = '';
`;
    fs.writeFileSync(indexPath, indexContent);
    console.log(`✅ Updated src/fonts/index.ts`);

  } catch (err) {
    console.error('❌ Failed to download font:', err.message);
    process.exit(1);
  }
}

main();
