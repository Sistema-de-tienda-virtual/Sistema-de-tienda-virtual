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

/**
 * RN-23 (Fase 6): devuelve al inventario lo que se descontó por un pedido que se cancela.
 * Se llama DENTRO de la transacción del cambio de estado, con su misma conexión.
 *
 * Solo devuelve lo que de verdad salió: las cantidades de los movimientos VENTA del pedido.
 * Un pedido sin ventas registradas (creado antes del checkout) no devuelve nada.
 * La tabla exige que una ENTRADA no lleve id_pedido (ck_movimiento_pedido_venta), así que el
 * pedido queda en el motivo. Bloquea las filas de inventario en orden de producto, igual que
 * descontarStock, para que no haya bloqueos cruzados.
 *
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @param {{ idPedido: number, idUsuario: number, codigo: string }} datos idUsuario: quien cancela
 * @returns {Promise<{ idProducto: number, cantidad: number }[]>} lo devuelto
 */
export async function devolverStock(conexion, { idPedido, idUsuario, codigo }) {
  const [vendidos] = await conexion.execute(
    `SELECT id_producto AS idProducto, CAST(SUM(cantidad) AS SIGNED) AS cantidad
       FROM movimiento_inventario
      WHERE id_pedido = ? AND tipo = 'VENTA'
      GROUP BY id_producto
      ORDER BY id_producto`,
    [idPedido],
  );
  for (const { idProducto, cantidad } of vendidos) {
    await conexion.execute('SELECT stock_actual FROM inventario WHERE id_producto = ? FOR UPDATE', [idProducto]);
    await conexion.execute('UPDATE inventario SET stock_actual = stock_actual + ? WHERE id_producto = ?', [cantidad, idProducto]);
    await conexion.execute(
      `INSERT INTO movimiento_inventario (id_producto, id_usuario, id_pedido, tipo, cantidad, motivo)
       VALUES (?, ?, NULL, 'ENTRADA', ?, ?)`,
      [idProducto, idUsuario, cantidad, `Devolución por cancelación del pedido ${codigo}`],
    );
  }
  return vendidos;
}
