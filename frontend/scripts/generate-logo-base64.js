import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the SVG favicon
const svgPath = path.join(__dirname, '..', 'public', 'favicon.svg');
const svgContent = fs.readFileSync(svgPath, 'utf-8');

// Create the base64 data URI
const svgBase64 = Buffer.from(svgContent).toString('base64');
const dataUri = `data:image/svg+xml;base64,${svgBase64}`;

// Generate the TypeScript file
const output = `// Auto-generated: ${new Date().toISOString()}
// Reserva logo as base64 SVG data URI for PDF and Excel exports.
// To update: re-run "node scripts/generate-logo-base64.js"
export const logoBase64 = '${dataUri}';
`;

const targetPath = path.join(__dirname, '..', 'src', 'utils', 'logoData.ts');
fs.writeFileSync(targetPath, output);

console.log('✅ Logo base64 written to src/utils/logoData.ts');
console.log(`   Size: ${(dataUri.length / 1024).toFixed(1)} KB`);
