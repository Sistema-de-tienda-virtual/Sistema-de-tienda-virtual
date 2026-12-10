import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { idParam, validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo pagos: consulta de los pagos simulados. Solo el administrador.
 * El registro lo hace el checkout con registrarPago (servicio.js).
 */
const router = Router();
const soloAdmin = [autenticar, requerirRol(ROLES.ADMINISTRADOR)];

// Resumen del periodo (P01, AD71). Va antes de /pagos/:id.
router.get('/pagos/resumen', ...soloAdmin, validar({ query: esquemas.resumen }), async (req, res) => {
  res.json(await servicio.resumen(req.consulta));
});

// Historial con búsqueda, estado y periodo (P02, AD72).
router.get('/pagos', ...soloAdmin, validar({ query: esquemas.listado }), async (req, res) => {
  res.json(await servicio.listar(req.consulta));
});

// Detalle de un pago (P03).
router.get('/pagos/:id', ...soloAdmin, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtener(req.params.id));
});

export default router;
