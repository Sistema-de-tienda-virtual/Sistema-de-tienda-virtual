import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { idParam, validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo catalogo-admin: productos (HU-009 a HU-011), categorías y ocasiones
 * (HU-012). Solo el administrador. Ver README.md de esta carpeta.
 */
const router = Router();
const soloAdmin = [autenticar, requerirRol(ROLES.ADMINISTRADOR)];

// ----- Productos -----
router.get('/admin/productos', ...soloAdmin, validar({ query: esquemas.filtrosProducto }), async (req, res) => {
  res.json(await servicio.listarProductos(req.consulta));
});

router.post('/admin/productos', ...soloAdmin, validar({ body: esquemas.crearProducto }), async (req, res) => {
  res.status(201).json(await servicio.crearProducto(req.body, req.usuario.id));
});

router.get('/admin/productos/:id', ...soloAdmin, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtenerProducto(req.params.id));
});

router.put('/admin/productos/:id', ...soloAdmin, validar({ params: idParam, body: esquemas.editarProducto }), async (req, res) => {
  res.json(await servicio.editarProducto(req.params.id, req.body));
});

router.patch('/admin/productos/:id/estado', ...soloAdmin, validar({ params: idParam, body: esquemas.cambiarEstadoProducto }), async (req, res) => {
  res.json(await servicio.cambiarEstadoProducto(req.params.id, req.body));
});

// ----- Categorías y ocasiones (misma forma) -----
for (const [ruta, tipo] of [['categorias', 'categoria'], ['ocasiones', 'ocasion']]) {
  const s = servicio.servicioEtiquetas(tipo);
  router.get(`/admin/${ruta}`, ...soloAdmin, async (_req, res) => res.json(await s.listar()));
  router.post(`/admin/${ruta}`, ...soloAdmin, validar({ body: esquemas.etiqueta }), async (req, res) => {
    res.status(201).json(await s.crear(req.body));
  });
  router.get(`/admin/${ruta}/:id`, ...soloAdmin, validar({ params: idParam }), async (req, res) => {
    res.json(await s.obtener(req.params.id));
  });
  router.put(`/admin/${ruta}/:id`, ...soloAdmin, validar({ params: idParam, body: esquemas.etiqueta }), async (req, res) => {
    res.json(await s.renombrar(req.params.id, req.body));
  });
  router.patch(`/admin/${ruta}/:id/estado`, ...soloAdmin, validar({ params: idParam, body: esquemas.cambiarEstadoEtiqueta }), async (req, res) => {
    res.json(await s.cambiarEstado(req.params.id, req.body));
  });
}

export default router;
