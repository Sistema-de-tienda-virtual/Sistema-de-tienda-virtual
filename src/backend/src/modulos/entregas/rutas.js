import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { idParam, validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo entregas: Entregas del repartidor (HU-035, HU-036).
 * Ver README.md de esta carpeta para historias, pantallas y rutas.
 */
const router = Router();
const soloRepartidor = [autenticar, requerirRol(ROLES.REPARTIDOR)];

// HU-035: entregas asignadas (D02) o ya entregadas (D04).
router.get('/repartidor/entregas', ...soloRepartidor, validar({ query: esquemas.filtrosEntregas }), async (req, res) => {
  res.json(await servicio.listarEntregas(req.usuario.id, req.consulta));
});

// HU-035: detalle de una entrega propia (D03).
router.get('/repartidor/entregas/:id', ...soloRepartidor, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtenerEntrega(req.usuario.id, req.params.id));
});

// HU-036: marcar En camino o Entregado (D03).
router.put('/repartidor/entregas/:id/estado', ...soloRepartidor, validar({ params: idParam, body: esquemas.cambiarEstado }), async (req, res) => {
  res.json(await servicio.cambiarEstado(req.usuario.id, req.params.id, req.body));
});

export default router;
