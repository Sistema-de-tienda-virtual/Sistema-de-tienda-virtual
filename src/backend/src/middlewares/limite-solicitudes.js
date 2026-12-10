import { ErrorApi } from '../comun/errores.js';

/**
 * Límite de solicitudes por dirección IP, en memoria (ventana deslizante).
 *
 * Complementa el bloqueo por cuenta de RN-31: ese bloqueo no frena a quien prueba una
 * contraseña común contra muchas cuentas (password spraying) ni a quien pide enlaces de
 * recuperación en masa. Con una sola instancia de la API basta guardar los intentos en
 * memoria; si se escala a varias, hay que moverlos a un almacén compartido.
 *
 * Detrás de un proxy, `req.ip` solo es la IP del cliente si `CONFIAR_PROXY` está activo
 * (ver app.js); si no, todos los usuarios compartirían el límite del proxy.
 */
const registros = new Map();

function vigentes(clave, ventanaMs, ahora) {
  const lista = (registros.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
  if (lista.length) registros.set(clave, lista);
  else registros.delete(clave);
  return lista;
}

/**
 * @param {object} opciones
 * @param {string} opciones.nombre      separa los contadores de cada ruta
 * @param {number} opciones.maximo      solicitudes permitidas en la ventana
 * @param {number} opciones.ventanaMs   duración de la ventana
 * @param {(estado: number) => boolean} [opciones.cuenta] qué respuestas suman (por defecto, todas)
 * @param {string} opciones.mensaje     texto para el usuario cuando se supera
 */
export function limitePorIp({ nombre, maximo, ventanaMs, cuenta = () => true, mensaje }) {
  return (req, res, next) => {
    const clave = `${nombre}:${req.ip}`;
    const ahora = Date.now();
    const lista = vigentes(clave, ventanaMs, ahora);

    if (lista.length >= maximo) {
      const segundos = Math.max(1, Math.ceil((lista[0] + ventanaMs - ahora) / 1000));
      res.set('Retry-After', String(segundos));
      return next(new ErrorApi(429, 'DEMASIADAS_SOLICITUDES', mensaje(segundos)));
    }

    res.on('finish', () => {
      if (!cuenta(res.statusCode)) return;
      registros.set(clave, [...vigentes(clave, ventanaMs, Date.now()), Date.now()]);
    });
    next();
  };
}

/** "1 minuto", "15 minutos" a partir de segundos. */
export function textoEspera(segundos) {
  const minutos = Math.ceil(segundos / 60);
  return minutos <= 1 ? '1 minuto' : `${minutos} minutos`;
}

/** Solo para pruebas. */
export function reiniciarLimites() {
  registros.clear();
}

// Limpieza periódica para que la memoria no crezca con IPs que ya no vuelven.
setInterval(() => {
  const ahora = Date.now();
  for (const [clave, lista] of registros) {
    if (!lista.length || ahora - lista[lista.length - 1] > 60 * 60 * 1000) registros.delete(clave);
  }
}, 10 * 60 * 1000).unref();
