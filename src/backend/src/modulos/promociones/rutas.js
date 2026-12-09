import { Router } from 'express';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';
import { validarId, validarPromocion } from './validacion.js';
import { listar, obtener, guardar } from './servicio.js';

const router = Router();
router.use('/admin/promociones', autenticar, requerirRol(ROLES.ADMINISTRADOR));

router.get('/admin/promociones', async (_req, res) => res.json(await listar()));
router.get('/admin/promociones/:id', async (req, res) =>
  res.json(await obtener(validarId(req.params.id))),
);
router.post('/admin/promociones', async (req, res) =>
  res.status(201).json(await guardar(validarPromocion(req.body))),
);
router.put('/admin/promociones/:id', async (req, res) =>
  res.json(await guardar(validarPromocion(req.body), validarId(req.params.id))),
);

export default router;
