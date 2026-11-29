import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { handleGenerateHttp } from './src/server/geminiService.js'

function geminiServerPlugin() {
  return {
    name: 'gemini-server-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && (req.url === '/api/generate' || req.url === '/api/health' || req.url.startsWith('/api/generate?') || req.url.startsWith('/api/health?') || req.url.startsWith('/api/tts'))) {
          handleGenerateHttp(req, res);
        } else {
          next();
        }
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && (req.url === '/api/generate' || req.url === '/api/health' || req.url.startsWith('/api/generate?') || req.url.startsWith('/api/health?') || req.url.startsWith('/api/tts'))) {
          handleGenerateHttp(req, res);
        } else {
          next();
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }

  return {
    plugins: [react(), tailwindcss(), geminiServerPlugin()],
  };
})
