import { errores } from '../../comun/errores.js';

/**
 * Función interna que este módulo entrega al checkout (plan Fase 6, sección 6).
 * La firma es una propuesta: se confirma en el acuerdo de contratos.
 */

/**
 * HU-028: registra el pago simulado de un pedido. Se llama DENTRO de la
 * transacción del checkout, con su misma conexión. Si el pago queda RECHAZADO
 * debe lanzar un error para que no se guarde el pedido.
 *
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @param {{ idPedido: number, monto: number, metodo: 'TARJETA'|'TRANSFERENCIA'|'CONTRAENTREGA' }} datos
 * @returns {Promise<{ idPago: number, estado: 'APROBADO'|'RECHAZADO' }>}
 */
// eslint-disable-next-line no-unused-vars
export async function registrarPago(conexion, datos) {
  throw errores.noImplementado('registrarPago aún no está implementado (módulo pagos).');
}
