import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Cabeceras de seguridad comunes a desarrollo y a la versión compilada. */
const cabeceras = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/**
 * Política de contenido para la versión compilada (`npm run preview`). En desarrollo no
 * se aplica porque Vite inyecta scripts en línea para la recarga en caliente.
 * Las fuentes vienen de Google Fonts (index.html).
 */
const politicaContenido = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

// En desarrollo, las llamadas a /api se redirigen al backend (src/backend).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    headers: cabeceras,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  preview: {
    headers: { ...cabeceras, 'Content-Security-Policy': politicaContenido },
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
