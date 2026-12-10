import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { registrarModulos } from './modulos/index.js';
import { manejadorErrores, rutaNoEncontrada } from './middlewares/manejador-errores.js';
import { cabecerasSeguridad } from './middlewares/cabeceras-seguridad.js';

export function crearApp() {
  const app = express();

  app.disable('x-powered-by');
  // Con proxy, req.ip sale de X-Forwarded-For solo si se confía en él; si no, se ignora
  // para que nadie falsee su IP y esquive los límites por dirección.
  app.set('trust proxy', config.confiarProxy ? 1 : false);
  app.use(cabecerasSeguridad);
  app.use(cors({ origin: config.origenFrontend }));
  app.use(express.json({ limit: '100kb' }));

  // Estado del servicio, útil para verificar que la API levantó.
  app.get('/api/salud', (_req, res) => res.json({ estado: 'ok' }));

  // Cada módulo registra sus rutas bajo /api (ver modulos/index.js).
  const api = express.Router();
  registrarModulos(api);
  app.use('/api', api);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}
