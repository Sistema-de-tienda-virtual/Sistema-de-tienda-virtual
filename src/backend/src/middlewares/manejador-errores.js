import { ErrorApi, errores } from '../comun/errores.js';
import { config } from '../config/env.js';

/** Ruta inexistente: 404 con el formato común. */
export function rutaNoEncontrada(req, _res, next) {
  next(errores.noEncontrado(`La ruta ${req.method} ${req.originalUrl} no existe.`));
}

/**
 * Traduce cualquier error al formato común. Los errores de MySQL que vienen de
 * las restricciones del script 01-crear-tablas.sql se convierten en mensajes
 * entendibles, por si algún módulo no los validó antes.
 */
// eslint-disable-next-line no-unused-vars
export function manejadorErrores(error, _req, res, _next) {
  let errorApi = error;

  if (!(error instanceof ErrorApi)) {
    if (error.type === 'entity.parse.failed') {
      errorApi = errores.solicitudInvalida('El cuerpo de la solicitud no es un JSON válido.');
    } else if (error.type === 'entity.too.large') {
      errorApi = new ErrorApi(413, 'CUERPO_DEMASIADO_GRANDE', 'La solicitud es demasiado grande.');
    } else if (error.code === 'ER_DUP_ENTRY') {
      errorApi = errores.conflicto('Ya existe un registro con esos datos.');
    } else if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      errorApi = errores.conflicto('No se puede eliminar porque tiene información relacionada.');
    } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      errorApi = errores.solicitudInvalida('Uno de los registros relacionados no existe.');
    } else if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
      errorApi = errores.solicitudInvalida('Los datos no cumplen las reglas del sistema.');
    } else if (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('[db]', error.message);
      errorApi = new ErrorApi(503, 'SERVICIO_NO_DISPONIBLE', 'No fue posible conectar con la base de datos.');
    } else {
      console.error(error);
      errorApi = new ErrorApi(500, 'ERROR_INTERNO', 'Ocurrió un error inesperado. Intenta de nuevo.');
      if (!config.esProduccion) errorApi.detalles = [{ campo: 'servidor', mensaje: error.message }];
    }
  }

  res.status(errorApi.estado).json(errorApi.aJson());
}
