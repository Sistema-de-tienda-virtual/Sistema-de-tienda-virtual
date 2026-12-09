import { Router } from 'express';
import { errores } from '../../comun/errores.js';
import { validar } from '../../comun/validar.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

const router = Router();

router.get(
  '/productos',
  validar({ query: esquemas.consulta }),
  async (req, res) => {
    res.json(await servicio.listar(req.consulta));
  },
);

router.get(
  '/productos/:id',
  validar({ params: esquemas.producto, query: esquemas.sinConsulta }),
  async (req, res) => {
    res.json(await servicio.detalle(req.params.id));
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
