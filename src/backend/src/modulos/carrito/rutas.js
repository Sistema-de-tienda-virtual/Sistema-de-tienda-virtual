import { Router } from 'express';
import { errores } from '../../comun/errores.js';
import { validar } from '../../comun/validar.js';
import { ROLES } from '../../comun/roles.js';
import { pool } from '../../config/db.js';
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import * as esquemas from './esquemas.js';
import { createCartRepository } from './repositorio.js';
import { createCartService } from './servicio.js';

const router = Router();
const carrito = createCartService(createCartRepository(pool));
router.use('/carrito', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const soloCliente = [
  autenticar,
  (req, _res, next) => {
    const id = req.usuario.id;
    if (!Number.isSafeInteger(id) || id <= 0 || String(id) !== req.token.sub) {
      return next(
        errores.noAutenticado(
          'No se pudo validar el identificador de la sesión.',
        ),
      );
    }
    next();
  },
  requerirRol(ROLES.CLIENTE),
];

router.get(
  '/carrito',
  ...soloCliente,
  validar({ query: esquemas.vacio, body: esquemas.vacio }),
  async (req, res) => {
    res.json(await carrito.get(String(req.usuario.id)));
  },
);

router.post(
  '/carrito/items',
  ...soloCliente,
  validar({ query: esquemas.vacio, body: esquemas.agregar }),
  async (req, res) => {
    res.json(await carrito.add(String(req.usuario.id), req.body));
  },
);

router.put(
  '/carrito/items/:id',
  ...soloCliente,
  validar({
    query: esquemas.vacio,
    params: esquemas.linea,
    body: esquemas.cambiar,
  }),
  async (req, res) => {
    res.json(
      await carrito.change(
        String(req.usuario.id),
        req.params.id,
        req.body.cantidad,
      ),
    );
  },
);

router.delete(
  '/carrito/items/:id',
  ...soloCliente,
  validar({
    query: esquemas.vacio,
    params: esquemas.linea,
    body: esquemas.vacio,
  }),
  async (req, res) => {
    res.json(await carrito.remove(String(req.usuario.id), req.params.id));
  },
);

router.use((error, _req, _res, next) => {
  next(
    error instanceof URIError && error.status === 400
      ? errores.solicitudInvalida(
          'La ruta contiene un identificador mal codificado.',
        )
      : error,
  );
});

export default router;
