import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo reportes: reportes del administrador y resúmenes de los paneles.
 */
const router = Router();
const soloAdmin = [autenticar, requerirRol(ROLES.ADMINISTRADOR)];
const personal = [autenticar, requerirRol(ROLES.ADMINISTRADOR, ROLES.EMPLEADO, ROLES.REPARTIDOR)];

// HU-041: ventas del periodo (AD60).
router.get('/reportes/ventas', ...soloAdmin, validar({ query: esquemas.periodo }), async (req, res) => {
  res.json(await servicio.ventas(req.consulta));
});

// HU-042: productos más vendidos (AD61).
router.get('/reportes/productos-mas-vendidos', ...soloAdmin, validar({ query: esquemas.masVendidos }), async (req, res) => {
  res.json(await servicio.masVendidos(req.consulta));
});

// HU-043: pedidos por estado (AD62).
router.get('/reportes/pedidos-por-estado', ...soloAdmin, validar({ query: esquemas.periodo }), async (req, res) => {
  res.json(await servicio.pedidosPorEstado(req.consulta));
});

// Resumen del administrador (AD10).
router.get('/dashboard/admin', ...soloAdmin, async (_req, res) => {
  res.json(await servicio.resumenAdministrador());
});

// Resumen del personal de tienda y reparto (E01).
router.get('/dashboard/employee', ...personal, async (req, res) => {
  res.json(await servicio.resumenEmpleado(req.usuario.id));
});

export default router;
