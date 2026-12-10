import { consultar, consultarUno, transaccion } from '../../config/db.js';
import { errores } from '../../comun/errores.js';
import { fechaHora, limites, pagina } from '../../comun/paginacion.js';

/**
 * Inventario: existencias, entradas, merma y el descuento por venta.
 * RN-15: el stock nunca se edita directamente; todo cambio deja un
 * movimiento_inventario. RN-G3: el stock nunca queda negativo.
 */

const CAMPOS_PRODUCTO = `
  p.id_producto AS idProducto, p.nombre, p.descripcion, p.precio,
  p.estado AS estadoProducto, c.id_categoria AS idCategoria, c.nombre AS categoria,
  p.fecha_ingreso AS fechaIngreso, p.vida_util_estimada_dias AS vidaUtilEstimadaDias,
  i.stock_actual AS stockActual, i.umbral_stock_minimo AS umbralStockMinimo`;

const ORIGEN_PRODUCTO = `
  FROM inventario i
  JOIN producto p ON p.id_producto = i.id_producto
  JOIN categoria c ON c.id_categoria = p.id_categoria`;

/**
 * Filtro por nivel de stock (el mismo criterio del resumen):
 * LOW = hay stock pero no supera el umbral; AVAILABLE = supera el umbral o no
 * tiene umbral; EMPTY = sin stock.
 */
const FILTRO_STOCK = {
  ALL: '',
  EMPTY: ' AND i.stock_actual = 0',
  LOW: ' AND i.stock_actual > 0 AND i.umbral_stock_minimo IS NOT NULL AND i.stock_actual <= i.umbral_stock_minimo',
  AVAILABLE: ' AND i.stock_actual > 0 AND (i.umbral_stock_minimo IS NULL OR i.stock_actual > i.umbral_stock_minimo)',
};

function aProducto(fila) {
  return {
    ...fila,
    idProducto: Number(fila.idProducto),
    precio: Number(fila.precio),
    idCategoria: Number(fila.idCategoria),
  };
}

function aMovimiento(fila, saldo) {
  return {
    idMovimiento: Number(fila.idMovimiento),
    idProducto: Number(fila.idProducto),
    idUsuario: Number(fila.idUsuario),
    idPedido: fila.idPedido == null ? null : Number(fila.idPedido),
    tipo: fila.tipo,
    cantidad: fila.cantidad,
    fecha: fechaHora(fila.fecha),
    motivo: fila.motivo,
    ...(saldo ?? {}),
  };
}

const noEncontrado = () => errores.noEncontrado('El producto no tiene inventario registrado.');

/** HU-037: existencias con búsqueda por nombre o código y filtro de stock. */
export async function listar(filtros) {
  const condiciones = [FILTRO_STOCK[filtros.stock]];
  const parametros = [];
  if (filtros.q) {
    condiciones.push(' AND (LOCATE(LOWER(?), LOWER(p.nombre)) > 0 OR CAST(p.id_producto AS CHAR) = ?)');
    parametros.push(filtros.q, filtros.q.replace(/^PR-0*/i, ''));
  }
  const donde = `WHERE 1 = 1${condiciones.join('')}`;
  const [{ total }] = await consultar(`SELECT COUNT(*) AS total ${ORIGEN_PRODUCTO} ${donde}`, parametros);
  const filas = await consultar(
    `SELECT ${CAMPOS_PRODUCTO} ${ORIGEN_PRODUCTO} ${donde}
      ORDER BY p.nombre, p.id_producto LIMIT ? OFFSET ?`,
    [...parametros, ...limites(filtros)],
  );
  return pagina(filas.map(aProducto), filtros, Number(total));
}

export async function obtener(idProducto) {
  const fila = await consultarUno(`SELECT ${CAMPOS_PRODUCTO} ${ORIGEN_PRODUCTO} WHERE i.id_producto = ?`, [idProducto]);
  if (!fila) throw noEncontrado();
  return aProducto(fila);
}

/** Historial de movimientos de un producto, del más reciente al más antiguo. */
export async function listarMovimientos(idProducto, filtros) {
  await obtener(idProducto);
  const parametros = [idProducto];
  let donde = 'WHERE id_producto = ?';
  if (filtros.tipo) {
    donde += ' AND tipo = ?';
    parametros.push(filtros.tipo);
  }
  const [{ total }] = await consultar(`SELECT COUNT(*) AS total FROM movimiento_inventario ${donde}`, parametros);
  const filas = await consultar(
    `SELECT id_movimiento AS idMovimiento, id_producto AS idProducto, id_usuario AS idUsuario,
            id_pedido AS idPedido, tipo, cantidad, fecha, motivo
       FROM movimiento_inventario ${donde}
      ORDER BY fecha DESC, id_movimiento DESC LIMIT ? OFFSET ?`,
    [...parametros, ...limites(filtros)],
  );
  return pagina(filas.map((fila) => aMovimiento(fila)), filtros, Number(total));
}

/** Bloquea la fila de inventario y registra un movimiento ENTRADA o MERMA. */
async function registrarMovimiento(idProducto, idUsuario, tipo, { cantidad, motivo }) {
  return transaccion(async (cx) => {
    const [[fila]] = await cx.execute('SELECT stock_actual AS stock FROM inventario WHERE id_producto = ? FOR UPDATE', [idProducto]);
    if (!fila) throw noEncontrado();
    const stockAnterior = fila.stock;
    const stockActual = tipo === 'ENTRADA' ? stockAnterior + cantidad : stockAnterior - cantidad;
    if (stockActual < 0) {
      throw errores.reglaNegocio(
        `No puedes registrar una merma de ${cantidad} unidades: el stock actual es ${stockAnterior}.`,
        'STOCK_INSUFICIENTE',
      );
    }
    if (stockActual > 2147483647) throw errores.solicitudInvalida('La cantidad supera el máximo de stock permitido.');

    await cx.execute('UPDATE inventario SET stock_actual = ? WHERE id_producto = ?', [stockActual, idProducto]);
    const [resultado] = await cx.execute(
      'INSERT INTO movimiento_inventario (id_producto, id_usuario, id_pedido, tipo, cantidad, motivo) VALUES (?, ?, NULL, ?, ?, ?)',
      [idProducto, idUsuario, tipo, cantidad, motivo],
    );
    const [[movimiento]] = await cx.execute(
      `SELECT id_movimiento AS idMovimiento, id_producto AS idProducto, id_usuario AS idUsuario,
              id_pedido AS idPedido, tipo, cantidad, fecha, motivo
         FROM movimiento_inventario WHERE id_movimiento = ?`,
      [resultado.insertId],
    );
    return aMovimiento(movimiento, { stockAnterior, stockActual });
  });
}

/** HU-037: suma stock con un movimiento ENTRADA. */
export function registrarEntrada(idProducto, idUsuario, datos) {
  return registrarMovimiento(idProducto, idUsuario, 'ENTRADA', datos);
}

/** HU-040: descuenta stock dañado con un movimiento MERMA y su motivo. */
export function registrarMerma(idProducto, idUsuario, datos) {
  return registrarMovimiento(idProducto, idUsuario, 'MERMA', datos);
}

/**
 * HU-038: descuenta el stock de los productos de un pedido confirmado.
 * Se llama DENTRO de la transacción del checkout, con su misma conexión.
 * Por cada ítem registra un movimiento VENTA y baja `inventario.stock_actual`.
 * Si algún producto no tiene stock suficiente lanza un error para que la
 * transacción completa se deshaga.
 *
 * Bloquea las filas en orden de producto (igual que devolverStock) para que dos
 * compras simultáneas no se bloqueen entre sí.
 *
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @param {{ idPedido: number, idUsuario: number, items: { idProducto: number, cantidad: number }[] }} datos
 */
export async function descontarStock(conexion, { idPedido, idUsuario, items }) {
  const porProducto = new Map();
  for (const { idProducto, cantidad } of items) {
    porProducto.set(Number(idProducto), (porProducto.get(Number(idProducto)) ?? 0) + cantidad);
  }
  const lineas = [...porProducto].sort(([a], [b]) => a - b);

  const faltantes = [];
  for (const [idProducto, cantidad] of lineas) {
    const [[fila]] = await conexion.execute(
      `SELECT i.stock_actual AS stock, p.nombre
         FROM inventario i JOIN producto p ON p.id_producto = i.id_producto
        WHERE i.id_producto = ? FOR UPDATE`,
      [idProducto],
    );
    const disponible = fila?.stock ?? 0;
    if (disponible < cantidad) {
      faltantes.push({ campo: `producto.${idProducto}`, mensaje: `${fila?.nombre ?? 'Un producto'}: quedan ${disponible} unidades.` });
    }
  }
  if (faltantes.length) {
    throw errores.conflicto('No hay stock suficiente para algunos productos del carrito.', faltantes);
  }

  for (const [idProducto, cantidad] of lineas) {
    await conexion.execute('UPDATE inventario SET stock_actual = stock_actual - ? WHERE id_producto = ?', [cantidad, idProducto]);
    await conexion.execute(
      `INSERT INTO movimiento_inventario (id_producto, id_usuario, id_pedido, tipo, cantidad, motivo)
       VALUES (?, ?, ?, 'VENTA', ?, NULL)`,
      [idProducto, idUsuario, idPedido, cantidad],
    );
  }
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
