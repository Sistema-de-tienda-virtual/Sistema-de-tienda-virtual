import { consultar, consultarUno } from '../../config/db.js';
import { fechaHora } from '../../comun/paginacion.js';

/**
 * Reportes (HU-041 a HU-043) y resúmenes de los paneles (AD10, E01).
 * RN-48: las ventas y el ranking solo cuentan pedidos ENTREGADOS, por la
 * fecha en que se entregaron.
 */

const ENTREGADO_EN_PERIODO = `p.estado = 'ENTREGADO'
  AND p.fecha_hora_entrega_real >= ? AND p.fecha_hora_entrega_real < DATE_ADD(?, INTERVAL 1 DAY)`;

const ESTADOS = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO', 'NO_ENTREGADO', 'CANCELADO'];

const STOCK_BAJO = 'i.stock_actual > 0 AND i.umbral_stock_minimo IS NOT NULL AND i.stock_actual <= i.umbral_stock_minimo';

const FRANJA = "CONCAT(TIME_FORMAT(f.hora_inicio, '%H:%i'), ' - ', TIME_FORMAT(f.hora_fin, '%H:%i'))";

/** HU-041: total vendido y desglose por semana (la semana empieza el lunes). */
export async function ventas({ desde, hasta }) {
  const total = await consultarUno(
    `SELECT COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS vendido FROM pedido p WHERE ${ENTREGADO_EN_PERIODO}`,
    [desde, hasta],
  );
  const semanas = await consultar(
    `SELECT DATE_FORMAT(DATE_SUB(DATE(p.fecha_hora_entrega_real), INTERVAL WEEKDAY(p.fecha_hora_entrega_real) DAY), '%Y-%m-%d') AS semanaInicio,
            COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS vendido
       FROM pedido p WHERE ${ENTREGADO_EN_PERIODO}
      GROUP BY semanaInicio ORDER BY semanaInicio`,
    [desde, hasta],
  );
  return {
    totalVendido: Number(total.vendido),
    cantidadPedidos: Number(total.pedidos),
    desde,
    hasta,
    ventasPorSemana: semanas.map((s) => ({
      semanaInicio: s.semanaInicio,
      totalVendido: Number(s.vendido),
      cantidadPedidos: Number(s.pedidos),
    })),
  };
}

/** HU-042: productos más vendidos por unidades. */
export async function masVendidos({ desde, hasta, limite }) {
  const filas = await consultar(
    `SELECT pr.id_producto AS idProducto, pr.nombre AS producto,
            SUM(ip.cantidad) AS unidades, SUM(ip.cantidad * ip.precio_unitario) AS ventas
       FROM pedido p
       JOIN item_pedido ip ON ip.id_pedido = p.id_pedido
       JOIN producto pr ON pr.id_producto = ip.id_producto
      WHERE ${ENTREGADO_EN_PERIODO}
      GROUP BY pr.id_producto, pr.nombre
      ORDER BY unidades DESC, pr.id_producto
      LIMIT ?`,
    [desde, hasta, String(limite)],
  );
  return filas.map((f) => ({
    idProducto: Number(f.idProducto),
    producto: f.producto,
    unidadesVendidas: Number(f.unidades),
    ventasProducto: Number(f.ventas),
  }));
}

/** HU-043: pedidos creados en el periodo agrupados por estado. */
export async function pedidosPorEstado({ desde, hasta }) {
  const filas = await consultar(
    `SELECT estado, COUNT(*) AS cantidad FROM pedido
      WHERE fecha_creacion >= ? AND fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
      GROUP BY estado ORDER BY estado`,
    [desde, hasta],
  );
  return filas.map((f) => ({ estado: f.estado, cantidad: Number(f.cantidad) }));
}

async function inventarioBajo() {
  const filas = await consultar(
    `SELECT p.id_producto AS idProducto, p.nombre, i.stock_actual AS stockActual, i.umbral_stock_minimo AS umbralStockMinimo
       FROM inventario i JOIN producto p ON p.id_producto = i.id_producto
      WHERE ${STOCK_BAJO}
      ORDER BY i.stock_actual, p.nombre LIMIT 5`,
  );
  return filas.map((f) => ({ ...f, idProducto: Number(f.idProducto) }));
}

async function contarStockBajo() {
  const { total } = await consultarUno(`SELECT COUNT(*) AS total FROM inventario i WHERE ${STOCK_BAJO}`);
  return Number(total);
}

/** Resumen del administrador (AD10): ventas de hoy, pedidos, stock bajo y actividad. */
export async function resumenAdministrador() {
  const hoy = await consultarUno(
    `SELECT COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS vendido FROM pedido
      WHERE estado = 'ENTREGADO' AND fecha_hora_entrega_real >= CURDATE()
        AND fecha_hora_entrega_real < DATE_ADD(CURDATE(), INTERVAL 1 DAY)`,
  );
  const conteos = await consultar('SELECT estado, COUNT(*) AS cantidad FROM pedido GROUP BY estado');
  const pedidosPorEstado = Object.fromEntries(ESTADOS.map((estado) => [estado, 0]));
  for (const { estado, cantidad } of conteos) pedidosPorEstado[estado] = Number(cantidad);

  const recientes = await consultar(
    `SELECT p.id_pedido AS idPedido, p.nombre_destinatario AS destinatario,
            DATE_FORMAT(p.fecha_entrega, '%Y-%m-%d') AS fechaEntrega, ${FRANJA} AS franja, p.estado
       FROM pedido p JOIN franja_horaria f ON f.id_franja_horaria = p.id_franja_horaria
      ORDER BY p.fecha_creacion DESC, p.id_pedido DESC LIMIT 10`,
  );
  const actividad = await consultar(
    `SELECT m.id_movimiento AS idMovimiento, m.id_producto AS idProducto, p.nombre AS producto,
            m.tipo, m.cantidad, m.fecha, m.id_usuario AS idUsuario, u.nombre AS responsable
       FROM movimiento_inventario m
       JOIN producto p ON p.id_producto = m.id_producto
       JOIN usuario u ON u.id_usuario = m.id_usuario
      ORDER BY m.fecha DESC, m.id_movimiento DESC LIMIT 10`,
  );

  return {
    ventasEntregadasHoy: Number(hoy.vendido),
    pedidosEntregadosHoy: Number(hoy.pedidos),
    cantidadPedidos: Object.values(pedidosPorEstado).reduce((suma, n) => suma + n, 0),
    pedidosPorEstado,
    productosStockBajo: await contarStockBajo(),
    inventarioBajo: await inventarioBajo(),
    pedidosRecientes: recientes.map((r) => ({ ...r, idPedido: Number(r.idPedido) })),
    actividadReciente: actividad.map((a) => ({
      ...a,
      idMovimiento: Number(a.idMovimiento),
      idProducto: Number(a.idProducto),
      idUsuario: Number(a.idUsuario),
      fecha: fechaHora(a.fecha),
    })),
  };
}

/** Resumen del personal de tienda y reparto (E01): lo propio de quien consulta. */
export async function resumenEmpleado(idUsuario) {
  const porEstado = async (estado) =>
    Number((await consultarUno('SELECT COUNT(*) AS total FROM pedido WHERE estado = ?', [estado])).total);

  const { enCamino } = await consultarUno(
    "SELECT COUNT(*) AS enCamino FROM pedido WHERE id_repartidor = ? AND estado = 'EN_CAMINO'",
    [idUsuario],
  );
  const { entregadas } = await consultarUno(
    `SELECT COUNT(*) AS entregadas FROM pedido
      WHERE id_repartidor = ? AND estado = 'ENTREGADO'
        AND fecha_hora_entrega_real >= CURDATE() AND fecha_hora_entrega_real < DATE_ADD(CURDATE(), INTERVAL 1 DAY)`,
    [idUsuario],
  );
  const { mermas } = await consultarUno(
    `SELECT COUNT(*) AS mermas FROM movimiento_inventario
      WHERE id_usuario = ? AND tipo = 'MERMA' AND fecha >= CURDATE() AND fecha < DATE_ADD(CURDATE(), INTERVAL 1 DAY)`,
    [idUsuario],
  );
  const actividad = await consultar(
    `SELECT m.id_movimiento AS idMovimiento, m.id_producto AS idProducto, p.nombre AS producto,
            m.tipo, m.cantidad, m.fecha
       FROM movimiento_inventario m JOIN producto p ON p.id_producto = m.id_producto
      WHERE m.id_usuario = ?
      ORDER BY m.fecha DESC, m.id_movimiento DESC LIMIT 5`,
    [idUsuario],
  );
  const entregas = await consultar(
    `SELECT p.id_pedido AS idPedido, p.nombre_destinatario AS destinatario,
            DATE_FORMAT(p.fecha_entrega, '%Y-%m-%d') AS fechaEntrega, ${FRANJA} AS franja, p.estado
       FROM pedido p JOIN franja_horaria f ON f.id_franja_horaria = p.id_franja_horaria
      WHERE p.id_repartidor = ? AND p.estado IN ('EN_CAMINO', 'ENTREGADO')
      ORDER BY (p.estado = 'EN_CAMINO') DESC, p.fecha_entrega DESC, p.id_pedido DESC LIMIT 20`,
    [idUsuario],
  );

  return {
    pedidosPorPrepararEnTienda: await porEstado('CONFIRMADO'),
    pedidosEnPreparacionEnTienda: await porEstado('EN_PREPARACION'),
    entregasEnCamino: Number(enCamino),
    entregadasHoy: Number(entregadas),
    productosStockBajo: await contarStockBajo(),
    mermasHoy: Number(mermas),
    inventarioBajo: await inventarioBajo(),
    actividadReciente: actividad.map((a) => ({
      ...a,
      idMovimiento: Number(a.idMovimiento),
      idProducto: Number(a.idProducto),
      fecha: fechaHora(a.fecha),
    })),
    entregasAsignadas: entregas.map((e) => ({ ...e, idPedido: Number(e.idPedido) })),
  };
}
