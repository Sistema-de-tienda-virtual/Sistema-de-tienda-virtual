import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { idParam, validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo usuarios: cuentas del personal (HU-006). Solo el administrador (RN-06).
 * Ver README.md de esta carpeta.
 */
const router = Router();
const soloAdmin = [autenticar, requerirRol(ROLES.ADMINISTRADOR)];

router.get('/admin/roles', ...soloAdmin, async (_req, res) => {
  res.json(await servicio.listarRoles());
});

router.get('/admin/usuarios', ...soloAdmin, validar({ query: esquemas.filtros }), async (req, res) => {
  res.json(await servicio.listar(req.consulta));
});

router.post('/admin/usuarios', ...soloAdmin, validar({ body: esquemas.crear }), async (req, res) => {
  res.status(201).json(await servicio.crear(req.body));
});

router.get('/admin/usuarios/:id', ...soloAdmin, validar({ params: idParam }), async (req, res) => {
  res.json(await servicio.obtener(req.params.id));
});

router.put('/admin/usuarios/:id/roles', ...soloAdmin, validar({ params: idParam, body: esquemas.cambiarRoles }), async (req, res) => {
  res.json(await servicio.cambiarRoles(req.params.id, req.body, req.usuario.id));
});

router.patch('/admin/usuarios/:id/estado', ...soloAdmin, validar({ params: idParam, body: esquemas.cambiarEstado }), async (req, res) => {
  res.json(await servicio.cambiarEstado(req.params.id, req.body, req.usuario.id));
});

export default router;
