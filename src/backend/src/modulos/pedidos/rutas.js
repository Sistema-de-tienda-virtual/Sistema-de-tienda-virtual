import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { idParam, validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo pedidos: Checkout y gestión de pedidos.
 * Ver README.md de esta carpeta para historias, pantallas y rutas.
 */
const router = Router();
const soloCliente = [autenticar, requerirRol(ROLES.CLIENTE)];
const soloAdmin = [autenticar, requerirRol(ROLES.ADMINISTRADOR)];
const personalTienda = [autenticar, requerirRol(ROLES.ADMINISTRADOR, ROLES.EMPLEADO)];

// HU-023: zonas de cobertura para la dirección de entrega (R05 / C06).
router.get('/zonas', ...soloCliente, async (_req, res) => {
  res.json(await servicio.listarZonas());
});

// HU-024: franjas de una fecha con su cupo disponible (R05 / C06).
router.get('/franjas', ...soloCliente, validar({ query: esquemas.consultaFranjas }), async (req, res) => {
  res.json(await servicio.listarFranjas(req.consulta.fecha));
});

// HU-023 a HU-026: confirmar el pedido con el carrito del cliente (R05–R06 / C06–C07).
router.post('/pedidos', ...soloCliente, validar({ body: esquemas.crearPedido }), async (req, res) => {
  res.status(201).json(await servicio.crearPedido(req.usuario.id, req.body));
});

// HU-029: historial de mis pedidos (R07 / C08). Va antes de /pedidos/:id.
router.get('/pedidos/mios', ...soloCliente, async (req, res) => {
  res.json(await servicio.listarMisPedidos(req.usuario.id));
});

// HU-030: detalle y estado de un pedido propio (R07 / C09).
router.get('/pedidos/:id', ...soloCliente, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtenerMiPedido(req.usuario.id, req.params.id));
});

// HU-032: todos los pedidos con filtros por estado, fecha de entrega y búsqueda (AD11).
router.get('/admin/pedidos', ...soloAdmin, validar({ query: esquemas.filtrosPedidos }), async (req, res) => {
  res.json(await servicio.listarPedidos(req.consulta));
});

// HU-032: detalle de un pedido (AD12).
router.get('/admin/pedidos/:id', ...soloAdmin, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtenerPedido(req.params.id));
});

// HU-033: cambiar el estado respetando el ciclo (AD13, AD16, AD17, AD18).
router.put('/admin/pedidos/:id/estado', ...soloAdmin, validar({ params: idParam, body: esquemas.cambiarEstado }), async (req, res) => {
  res.json(await servicio.cambiarEstado(req.params.id, req.body, req.usuario.id));
});

// E02 (HU-033): pedidos confirmados o en preparación para el personal de tienda.
router.get('/empleado/pedidos', ...personalTienda, validar({ query: esquemas.filtrosPorPreparar }), async (req, res) => {
  res.json(await servicio.listarPorPreparar(req.consulta));
});

router.get('/empleado/pedidos/:id', ...personalTienda, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtenerPorPreparar(req.params.id));
});

// E02: iniciar la preparación (Confirmado → En preparación), con el mismo ciclo de RN-29.
router.put('/empleado/pedidos/:id/estado', ...personalTienda, validar({ params: idParam, body: esquemas.iniciarPreparacion }), async (req, res) => {
  await servicio.obtenerPorPreparar(req.params.id);
  res.json(await servicio.cambiarEstado(req.params.id, req.body, req.usuario.id));
});

// HU-034: asignar o cambiar el repartidor de un pedido en preparación (AD14, AD15).
router.put('/admin/pedidos/:id/repartidor', ...soloAdmin, validar({ params: idParam, body: esquemas.asignarRepartidor }), async (req, res) => {
  res.json(await servicio.asignarRepartidor(req.params.id, req.body));
});

// AD70: zonas de cobertura (RN-23). No se borran; se desactivan.
router.get('/admin/zonas', ...soloAdmin, async (_req, res) => {
  res.json(await servicio.listarZonasAdmin());
});
router.post('/admin/zonas', ...soloAdmin, validar({ body: esquemas.crearZona }), async (req, res) => {
  res.status(201).json(await servicio.crearZona(req.body));
});
router.put('/admin/zonas/:id', ...soloAdmin, validar({ params: idParam, body: esquemas.editarZona }), async (req, res) => {
  res.json(await servicio.editarZona(req.params.id, req.body));
});

// AD70: franjas horarias con su cupo (RN-24). No se borran; se desactivan.
router.get('/admin/franjas', ...soloAdmin, async (_req, res) => {
  res.json(await servicio.listarFranjasAdmin());
});
router.post('/admin/franjas', ...soloAdmin, validar({ body: esquemas.crearFranja }), async (req, res) => {
  res.status(201).json(await servicio.crearFranja(req.body));
});
router.put('/admin/franjas/:id', ...soloAdmin, validar({ params: idParam, body: esquemas.editarFranja }), async (req, res) => {
  res.json(await servicio.editarFranja(req.params.id, req.body));
});

export default router;
