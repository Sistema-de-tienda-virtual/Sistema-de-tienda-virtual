import { errores } from '../../comun/errores.js';

/**
 * Funciones internas que este módulo entrega al checkout (plan Fase 6, sección 6).
 * La firma es una propuesta: se confirma en el acuerdo de contratos.
 */

/**
 * HU-038: descuenta el stock de los productos de un pedido confirmado.
 * Se llama DENTRO de la transacción del checkout, con su misma conexión.
 * Por cada ítem registra un movimiento VENTA y baja `inventario.stock_actual`.
 * Si algún producto no tiene stock suficiente debe lanzar un error para que la
 * transacción completa se deshaga.
 *
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @param {{ idPedido: number, idUsuario: number, items: { idProducto: number, cantidad: number }[] }} datos
 */
// eslint-disable-next-line no-unused-vars
export async function descontarStock(conexion, datos) {
  throw errores.noImplementado('descontarStock aún no está implementado (módulo inventario).');
}
