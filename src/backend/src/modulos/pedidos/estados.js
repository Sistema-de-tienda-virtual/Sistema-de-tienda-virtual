/**
 * Ciclo de estados del pedido (RN-29, HU-033, HU-036). Sin base de datos para poder
 * probarlo en pruebas/unitarias/pedidos.test.js.
 *
 *   CONFIRMADO → EN_PREPARACION → EN_CAMINO → ENTREGADO
 *   EN_CAMINO → NO_ENTREGADO → EN_PREPARACION (reprogramar) o CANCELADO   (HU-036 CA-4)
 *   CONFIRMADO, EN_PREPARACION o NO_ENTREGADO → CANCELADO                   (HU-033 CA-3)
 *
 * Cancelar y no entregar exigen un motivo (ck_historial_motivo, script 05).
 */

export const NOMBRE_ESTADO = {
  CONFIRMADO: 'Confirmado',
  EN_PREPARACION: 'En preparación',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
  NO_ENTREGADO: 'No entregado',
};

/** Estados a los que puede pasar cada uno, además de CANCELADO. ENTREGADO y CANCELADO son finales. */
export const SIGUIENTES_ESTADOS = {
  CONFIRMADO: ['EN_PREPARACION'],
  EN_PREPARACION: ['EN_CAMINO'],
  EN_CAMINO: ['ENTREGADO', 'NO_ENTREGADO'],
  NO_ENTREGADO: ['EN_PREPARACION'],
};

/** HU-033 CA-3: solo se cancela un pedido que no está en reparto (o que volvió sin entregarse). */
export const ESTADOS_CANCELABLES = ['CONFIRMADO', 'EN_PREPARACION', 'NO_ENTREGADO'];

/** HU-033 CA-3 y HU-036 CA-4: estos cambios exigen explicar el motivo. */
export const ESTADOS_CON_MOTIVO = ['CANCELADO', 'NO_ENTREGADO'];

const nombres = (lista) => lista.map((e) => `«${NOMBRE_ESTADO[e]}»`).join(' o ');

/**
 * Devuelve el mensaje que explica por qué no se permite el cambio, o null si se permite.
 *
 * @param {string} actual estado guardado
 * @param {string} nuevo estado pedido
 * @param {{ tieneRepartidor: boolean }} pedido
 */
export function motivoRechazoTransicion(actual, nuevo, { tieneRepartidor }) {
  if (nuevo === actual) return `El pedido ya está en estado «${NOMBRE_ESTADO[actual]}».`;
  const siguientes = SIGUIENTES_ESTADOS[actual];
  if (!siguientes) return `El pedido está «${NOMBRE_ESTADO[actual]}» y ya no cambia de estado.`;
  if (nuevo === 'CANCELADO') {
    return ESTADOS_CANCELABLES.includes(actual) ? null : 'No se puede cancelar un pedido que ya salió a reparto.';
  }
  if (!siguientes.includes(nuevo)) {
    return `No se puede pasar de «${NOMBRE_ESTADO[actual]}» a «${NOMBRE_ESTADO[nuevo]}»: el pedido solo avanza a ${nombres(siguientes)}.`;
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
