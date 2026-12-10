import { config } from '../config/env.js';

/**
 * Cabeceras de seguridad para las respuestas de la API (JSON). La API no sirve HTML,
 * así que la política de contenido no permite cargar nada ni incrustarla en marcos.
 * HSTS solo en producción, donde la API va detrás de HTTPS.
 */
export function cabecerasSeguridad(_req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Resource-Policy': 'same-site',
    'Cache-Control': 'no-store',
  });
  if (config.esProduccion) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
}
