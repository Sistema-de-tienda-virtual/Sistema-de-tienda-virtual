import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { idParam, validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo inventario: existencias, entradas, movimientos y merma.
 * Consultar y registrar merma: administrador y empleado. Registrar entradas: administrador.
 */
const router = Router();
const personal = [autenticar, requerirRol(ROLES.ADMINISTRADOR, ROLES.EMPLEADO)];
const soloAdmin = [autenticar, requerirRol(ROLES.ADMINISTRADOR)];

// HU-037: existencias con búsqueda y filtro por nivel de stock (E01, AD30).
router.get('/inventario', ...personal, validar({ query: esquemas.listado }), async (req, res) => {
  res.json(await servicio.listar(req.consulta));
});

// Detalle del inventario de un producto (E03, AD31).
router.get('/inventario/:id', ...personal, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtener(req.params.id));
});

// Historial de movimientos de un producto (E05, AD34).
router.get('/inventario/:id/movimientos', ...personal, validar({ params: idParam, query: esquemas.movimientos }), async (req, res) => {
  res.json(await servicio.listarMovimientos(req.params.id, req.consulta));
});

// HU-037: entrada de stock (AD32).
router.post('/inventario/:id/entradas', ...soloAdmin, validar({ params: idParam, body: esquemas.entrada }), async (req, res) => {
  res.status(201).json(await servicio.registrarEntrada(req.params.id, req.usuario.id, req.body));
});

// HU-040: merma con motivo (E06, AD35).
router.post('/inventario/:id/mermas', ...personal, validar({ params: idParam, body: esquemas.merma }), async (req, res) => {
  res.status(201).json(await servicio.registrarMerma(req.params.id, req.usuario.id, req.body));
});

export default router;
