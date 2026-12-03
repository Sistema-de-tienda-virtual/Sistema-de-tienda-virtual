import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo pedidos: Checkout y gestión de pedidos.
 * Ver README.md de esta carpeta para historias, pantallas y rutas.
 */
const router = Router();
const soloCliente = [autenticar, requerirRol(ROLES.CLIENTE)];

// HU-023: zonas de cobertura para la dirección de entrega (R05 / C06).
router.get('/zonas', ...soloCliente, async (_req, res) => {
  res.json(await servicio.listarZonas());
});

// HU-024: franjas de una fecha con su cupo disponible (R05 / C06).
router.get('/franjas', ...soloCliente, validar({ query: esquemas.consultaFranjas }), async (req, res) => {
  res.json(await servicio.listarFranjas(req.consulta.fecha));
});

export default router;
