/**
 * Ciclo de estados del pedido (RN-29, HU-033). Sin base de datos para poder
 * probarlo en pruebas/unitarias/pedidos.test.js.
 *
 *   CONFIRMADO → EN_PREPARACION → EN_CAMINO → ENTREGADO
 *   CONFIRMADO o EN_PREPARACION → CANCELADO
 */

export const NOMBRE_ESTADO = {
  CONFIRMADO: 'Confirmado',
  EN_PREPARACION: 'En preparación',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

/** Único estado al que avanza cada uno; ENTREGADO y CANCELADO son finales. */
export const SIGUIENTE_ESTADO = { CONFIRMADO: 'EN_PREPARACION', EN_PREPARACION: 'EN_CAMINO', EN_CAMINO: 'ENTREGADO' };

/** HU-033 CA-3: solo se cancela un pedido que todavía no salió a reparto. */
export const ESTADOS_CANCELABLES = ['CONFIRMADO', 'EN_PREPARACION'];

/**
 * Devuelve el mensaje que explica por qué no se permite el cambio, o null si se permite.
 *
 * @param {string} actual estado guardado
 * @param {string} nuevo estado pedido
 * @param {{ tieneRepartidor: boolean }} pedido
 */
export function motivoRechazoTransicion(actual, nuevo, { tieneRepartidor }) {
  if (nuevo === actual) return `El pedido ya está en estado «${NOMBRE_ESTADO[actual]}».`;
  if (!SIGUIENTE_ESTADO[actual]) return `El pedido está «${NOMBRE_ESTADO[actual]}» y ya no cambia de estado.`;
  if (nuevo === 'CANCELADO') {
    return ESTADOS_CANCELABLES.includes(actual) ? null : 'No se puede cancelar un pedido que ya salió a reparto.';
  }
  if (SIGUIENTE_ESTADO[actual] !== nuevo) {
    return `No se puede pasar de «${NOMBRE_ESTADO[actual]}» a «${NOMBRE_ESTADO[nuevo]}»: el pedido solo avanza a «${NOMBRE_ESTADO[SIGUIENTE_ESTADO[actual]]}».`;
  }
  if (nuevo === 'EN_CAMINO' && !tieneRepartidor) return 'Asigna un repartidor antes de marcar el pedido «En camino».';
  return null;
}

/**
 * HU-034: el repartidor se asigna o se cambia solo mientras el pedido está En preparación
 * (CA-1, CA-2 y CA-3). Devuelve el motivo del rechazo o null.
 */
export function motivoRechazoAsignacion(estado) {
  if (estado === 'EN_PREPARACION') return null;
  if (estado === 'CONFIRMADO') return 'El pedido debe estar en preparación antes de asignar repartidor.';
  return `No se puede cambiar el repartidor de un pedido «${NOMBRE_ESTADO[estado]}».`;
}
