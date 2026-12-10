import { consultar, consultarUno } from '../../config/db.js';
import { errores } from '../../comun/errores.js';
import { fechaHora, limites, pagina } from '../../comun/paginacion.js';

/**
 * Pago simulado (HU-027, HU-028). El pago se registra dentro de la
 * transacción del checkout y queda como historial: nunca se borra.
 */

const CAMPOS = 'id_pago AS idPago, id_pedido AS idPedido, monto, metodo, estado, fecha_hora AS fechaHora';

function aPago(fila) {
  return {
    idPago: Number(fila.idPago),
    idPedido: Number(fila.idPedido),
    monto: Number(fila.monto),
    metodo: fila.metodo,
    estado: fila.estado,
    fechaHora: fechaHora(fila.fechaHora),
  };
}

/**
 * HU-028: registra el pago simulado de un pedido. Se llama DENTRO de la
 * transacción del checkout, con su misma conexión. El pago simulado siempre
 * se aprueba; si algún día se rechaza, se lanza un error para que no se
 * guarde el pedido.
 *
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @param {{ idPedido: number, monto: number, metodo: 'TARJETA'|'TRANSFERENCIA'|'CONTRAENTREGA' }} datos
 * @returns {Promise<{ idPago: number, estado: 'APROBADO'|'RECHAZADO' }>}
 */
export async function registrarPago(conexion, { idPedido, monto, metodo }) {
  if (!(Number(monto) > 0)) {
    throw errores.reglaNegocio('El pedido no tiene un total válido para registrar el pago.', 'PAGO_INVALIDO');
  }
  const estado = 'APROBADO';
  const [resultado] = await conexion.execute(
    'INSERT INTO pago (id_pedido, monto, metodo, estado) VALUES (?, ?, ?, ?)',
    [idPedido, monto, metodo, estado],
  );
  return { idPago: resultado.insertId, estado };
}

const PERIODO = 'fecha_hora >= ? AND fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)';

/** Resumen de pagos de un periodo con los cinco más recientes (P01, AD71). */
export async function resumen({ desde, hasta }) {
  const totales = await consultarUno(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(estado = 'APROBADO'), 0) AS aprobados,
            COALESCE(SUM(estado = 'PENDIENTE'), 0) AS pendientes,
            COALESCE(SUM(estado = 'RECHAZADO'), 0) AS rechazados,
            COALESCE(SUM(CASE WHEN estado = 'APROBADO' THEN monto ELSE 0 END), 0) AS montoAprobado
       FROM pago WHERE ${PERIODO}`,
    [desde, hasta],
  );
  const recientes = await consultar(
    `SELECT ${CAMPOS} FROM pago WHERE ${PERIODO} ORDER BY fecha_hora DESC, id_pago DESC LIMIT 5`,
    [desde, hasta],
  );
  return {
    total: Number(totales.total),
    aprobados: Number(totales.aprobados),
    pendientes: Number(totales.pendientes),
    rechazados: Number(totales.rechazados),
    montoAprobado: Number(totales.montoAprobado),
    recientes: recientes.map(aPago),
  };
}

/** Historial de pagos con filtros (P02, AD72). */
export async function listar(filtros) {
  const condiciones = [];
  const parametros = [];
  if (filtros.q !== undefined) {
    condiciones.push('(id_pedido = ? OR id_pago = ?)');
    parametros.push(filtros.q, filtros.q);
  }
  if (filtros.estado) {
    condiciones.push('estado = ?');
    parametros.push(filtros.estado);
  }
  if (filtros.desde) {
    condiciones.push(PERIODO);
    parametros.push(filtros.desde, filtros.hasta);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const [{ total }] = await consultar(`SELECT COUNT(*) AS total FROM pago ${donde}`, parametros);
  const filas = await consultar(
    `SELECT ${CAMPOS} FROM pago ${donde} ORDER BY fecha_hora DESC, id_pago DESC LIMIT ? OFFSET ?`,
    [...parametros, ...limites(filtros)],
  );
  return pagina(filas.map(aPago), filtros, Number(total));
}

export async function obtener(idPago) {
  const fila = await consultarUno(`SELECT ${CAMPOS} FROM pago WHERE id_pago = ?`, [idPago]);
  if (!fila) throw errores.noEncontrado('El pago no existe.');
  return aPago(fila);
}
