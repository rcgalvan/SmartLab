import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function apiFallbackPlugin() {
  return {
    name: 'api-fallback-plugin',
    configureServer(server) {
      server.middlewares.use('/api/generate-week-block-manual', async (req, res, next) => {
        if (req.method !== 'POST') return next();

        // Check if standalone server on port 3001 is answering
        try {
          const probe = await fetch('http://localhost:3001/api/health', {
            signal: AbortSignal.timeout(400),
          });
          if (probe.ok) {
            // Port 3001 is active; pass to Vite proxy
            return next();
          }
        } catch (e) {
          // Port 3001 is inactive; handle in-process
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          try {
            const data = JSON.parse(body || '{}');
            const { courseCode, courseTitle, block, uploadedReference = '', existingCourseManuals = [] } = data;
            if (!courseCode || !block) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'courseCode and block object are required.', success: false }));
              return;
            }
            const course = { code: courseCode, title: courseTitle || courseCode };
            const { generateUniqueWeekBlockManual } = await import('./server/manualGenerator.js');
            const manual = await generateUniqueWeekBlockManual({
              course,
              block,
              uploadedReference,
              existingCourseManuals,
            });
            res.statusCode = 200;
            res.end(JSON.stringify({ success: true, manual }));
          } catch (err) {
            console.error('[Vite Dev API] Error generating manual:', err);
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err.message || 'Generation failed', success: false }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), apiFallbackPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('docx') || id.includes('xml') || id.includes('jszip')) {
              return 'vendor-docx';
            }
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('purify')) {
              return 'vendor-pdf';
            }
            if (id.includes('xlsx')) {
              return 'vendor-xlsx';
            }
            if (id.includes('react') || id.includes('scheduler')) {
              return 'vendor-react';
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
