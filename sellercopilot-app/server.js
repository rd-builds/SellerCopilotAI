// ============================================================
// SellerCopilot — Standalone Server-Side API Server
// Run with: node server.js
// ============================================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleGenerateHttp, GEMINI_MODEL } from './src/server/geminiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to load .env / .env.local without requiring third-party dotenv
function loadLocalEnv() {
  const envFiles = ['.env.local', '.env'];
  for (const file of envFiles) {
    const fullPath = path.resolve(__dirname, file);
    if (fs.existsSync(fullPath)) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const lines = content.split(/\r?\n/);
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const eqIdx = trimmed.indexOf('=');
          if (eqIdx !== -1) {
            const key = trimmed.slice(0, eqIdx).trim();
            const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"](.*)['"]$/, '$1');
            if (key && !process.env[key]) {
              process.env[key] = val;
            }
          }
        }
      } catch (err) {
        console.warn(`Could not read ${file}:`, err.message);
      }
    }
  }
}

loadLocalEnv();

const PORT = process.env.PORT || 3001;
const server = http.createServer((req, res) => {
  handleGenerateHttp(req, res);
});

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(` SellerCopilot Gemini API Server running at http://localhost:${PORT}`);
  console.log(` Model: ${GEMINI_MODEL} (Google Interactions API)`);
  console.log(` GEMINI_API_KEY configured: ${Boolean(process.env.GEMINI_API_KEY)}`);
  console.log(` Endpoints:`);
  console.log(`   - POST http://localhost:${PORT}/api/generate`);
  console.log(`   - GET  http://localhost:${PORT}/api/health`);
  console.log(`======================================================\n`);
});
