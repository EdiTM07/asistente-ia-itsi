import process from 'node:process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000';
const allowedEmbedOrigins = (process.env.ALLOWED_EMBED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

function embedSecurityHeadersPlugin() {
  return {
    name: 'itsi-embed-security-headers',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || '/').split('?')[0];
        if (pathname === '/embed') {
          const ancestors = ["'self'", ...allowedEmbedOrigins].join(' ');
          res.setHeader('Content-Security-Policy', `frame-ancestors ${ancestors}`);
          res.setHeader('Permissions-Policy', 'microphone=(self)');
        } else if (pathname === '/widget.js') {
          res.setHeader('Cache-Control', 'public, max-age=300');
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        } else {
          res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
          res.setHeader('X-Frame-Options', 'DENY');
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), embedSecurityHeadersPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      usePolling: true,
    },
    proxy: {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
});
