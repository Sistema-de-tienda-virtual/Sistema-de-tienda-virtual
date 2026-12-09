import { consultar, consultarUno, transaccion } from '../../config/db.js';
import { errores } from '../../comun/errores.js';
import { ROLES } from '../../comun/roles.js';
import { motivoRechazoAsignacion, motivoRechazoTransicion } from './estados.js';
import { ahoraLocal, disponibilidadFranja } from './franjas.js';
import { codigoPedido, interpretarBusqueda } from './formato.js';

// ---------------------------------------------------------------------------
// Zonas y franjas de entrega: HU-023 y HU-024
// ---------------------------------------------------------------------------

/** HU-023 (RN-23): zonas con cobertura que el cliente puede elegir en el checkout. */
export async function listarZonas() {
  return consultar("SELECT id_zona AS id, nombre FROM zona WHERE estado = 'ACTIVA' ORDER BY nombre");
}

/**
 * HU-024: franjas activas con su cupo para una fecha (RN-24, RN-G1).
 * El cupo se cuenta por (franja, fecha) con el índice ix_pedido_franja_fecha;
 * los pedidos cancelados no ocupan cupo.
 */
export async function listarFranjas(fecha) {
  const filas = await consultar(
    `SELECT f.id_franja_horaria AS id, f.hora_inicio AS horaInicio, f.hora_fin AS horaFin,
            f.cupo_maximo AS cupoMaximo, COUNT(p.id_pedido) AS ocupados
       FROM franja_horaria f
       LEFT JOIN pedido p ON p.id_franja_horaria = f.id_franja_horaria
                         AND p.fecha_entrega = ? AND p.estado <> 'CANCELADO'
      WHERE f.estado = 'ACTIVA'
      GROUP BY f.id_franja_horaria, f.hora_inicio, f.hora_fin, f.cupo_maximo
      ORDER BY f.hora_inicio`,
    [fecha],
  );
  const ahora = ahoraLocal();
  return filas.map((fila) => {
    const franja = { ...fila, ocupados: Number(fila.ocupados) };
    return { ...franja, ...disponibilidadFranja(franja, fecha, ahora) };
  });
}

// ---------------------------------------------------------------------------
// Gestión del administrador: HU-032
// ---------------------------------------------------------------------------

const SELECT_PEDIDO = `
  SELECT p.id_pedido AS id, p.fecha_creacion AS fechaCreacion, p.estado, p.total,
         p.id_usuario AS idCliente, u.nombre AS cliente, u.correo AS correoCliente,
         p.nombre_comprador AS comprador, p.nombre_destinatario AS destinatario,
         p.fecha_entrega AS fechaEntrega, p.id_franja_horaria AS idFranja,
         f.hora_inicio AS horaInicio, f.hora_fin AS horaFin,
         p.id_repartidor AS idRepartidor, r.nombre AS repartidor,
         p.dedicatoria, p.fecha_hora_entrega_real AS fechaHoraEntregaReal,
         d.direccion, d.barrio, d.ciudad, d.referencia, d.id_zona AS idZona, z.nombre AS zona
    FROM pedido p
    JOIN usuario u ON u.id_usuario = p.id_usuario
    JOIN franja_horaria f ON f.id_franja_horaria = p.id_franja_horaria
    LEFT JOIN usuario r ON r.id_usuario = p.id_repartidor
    LEFT JOIN direccion_entrega d ON d.id_pedido = p.id_pedido
    LEFT JOIN zona z ON z.id_zona = d.id_zona`;

/** Fila plana → pedido con código y la dirección agrupada (RN-G2: comprador y destinatario por separado). */
function aPedido({ direccion, barrio, ciudad, referencia, idZona, zona, ...resto }) {
  return {
    ...resto,
    codigo: codigoPedido(resto.id),
    entrega: direccion === null ? null : { direccion, barrio, ciudad, referencia, idZona, zona },
  };
}

/** AD11 Pedidos: todos, del más reciente al más antiguo, filtrables por estado, fecha de entrega y búsqueda. */
export async function listarPedidos({ estado, fecha, busqueda }) {
  const condiciones = [];
  const parametros = [];
  if (estado) {
    condiciones.push('p.estado = ?');
    parametros.push(estado);
  }
  if (fecha) {
    condiciones.push('p.fecha_entrega = ?');
    parametros.push(fecha);
  }
  if (busqueda) {
    const { id, patron } = interpretarBusqueda(busqueda);
    condiciones.push('(p.id_pedido = ? OR p.nombre_comprador LIKE ? OR p.nombre_destinatario LIKE ? OR u.nombre LIKE ?)');
    parametros.push(id ?? 0, patron, patron, patron);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const filas = await consultar(`${SELECT_PEDIDO} ${donde} ORDER BY p.fecha_creacion DESC, p.id_pedido DESC`, parametros);
  return filas.map(aPedido);
}

/** AD12 Detalle del pedido con sus productos (precio congelado al confirmar, RN-13). */
export async function obtenerPedido(id) {
  const fila = await consultarUno(`${SELECT_PEDIDO} WHERE p.id_pedido = ?`, [id]);
  if (!fila) throw errores.noEncontrado('El pedido no existe.');
  const items = await consultar(
    `SELECT ip.id_producto AS idProducto, pr.nombre, ip.cantidad, ip.precio_unitario AS precioUnitario,
            ip.cantidad * ip.precio_unitario AS subtotal
       FROM item_pedido ip
       JOIN producto pr ON pr.id_producto = ip.id_producto
      WHERE ip.id_pedido = ?
      ORDER BY ip.id_item_pedido`,
    [id],
  );
  return { ...aPedido(fila), items };
}

// ---------------------------------------------------------------------------
// Cambio de estado: HU-033
// ---------------------------------------------------------------------------

/**
 * AD13 Cambiar estado. Respeta el ciclo (RN-29, AD16) y al marcar ENTREGADO guarda
 * la fecha y hora real (ck_pedido_entrega_real). El pedido se bloquea con FOR UPDATE
 * para que dos cambios simultáneos no se salten el ciclo.
 */
export async function cambiarEstado(id, { estado }) {
  await transaccion(async (cx) => {
    const [filas] = await cx.execute('SELECT estado, id_repartidor FROM pedido WHERE id_pedido = ? FOR UPDATE', [id]);
    if (!filas.length) throw errores.noEncontrado('El pedido no existe.');
    const rechazo = motivoRechazoTransicion(filas[0].estado, estado, { tieneRepartidor: filas[0].id_repartidor !== null });
    if (rechazo) throw errores.reglaNegocio(rechazo);
    await cx.execute(
      `UPDATE pedido SET estado = ?, fecha_hora_entrega_real = ${estado === 'ENTREGADO' ? 'NOW()' : 'NULL'} WHERE id_pedido = ?`,
      [estado, id],
    );
  });
  return obtenerPedido(id);
}

// ---------------------------------------------------------------------------
// Asignación de repartidor: HU-034
// ---------------------------------------------------------------------------

/**
 * AD14 Asignar repartidor. Solo con el pedido En preparación (CA-1 a CA-3) y solo a una
 * cuenta ACTIVA con rol REPARTIDOR (AD15, sección 6 del plan). Reemplaza al anterior:
 * un pedido tiene un repartidor a la vez (RN-25).
 */
export async function asignarRepartidor(id, { idRepartidor }) {
  await transaccion(async (cx) => {
    const [pedidos] = await cx.execute('SELECT estado FROM pedido WHERE id_pedido = ? FOR UPDATE', [id]);
    if (!pedidos.length) throw errores.noEncontrado('El pedido no existe.');
    const rechazo = motivoRechazoAsignacion(pedidos[0].estado);
    if (rechazo) throw errores.reglaNegocio(rechazo);

    const [repartidores] = await cx.execute(
      `SELECT 1 FROM usuario u
         JOIN usuario_rol ur ON ur.id_usuario = u.id_usuario
         JOIN rol r ON r.id_rol = ur.id_rol
        WHERE u.id_usuario = ? AND u.estado = 'ACTIVO' AND r.nombre = ?`,
      [idRepartidor, ROLES.REPARTIDOR],
    );
    if (!repartidores.length) {
      throw errores.validacion([{ campo: 'idRepartidor', mensaje: 'El repartidor no existe o no está activo.' }]);
    }
    await cx.execute('UPDATE pedido SET id_repartidor = ? WHERE id_pedido = ?', [idRepartidor, id]);
  });
  return obtenerPedido(id);
}

// ---------------------------------------------------------------------------
// Pedidos del cliente: HU-029 y HU-030
// ---------------------------------------------------------------------------

/** R07 / C08 Mis pedidos: solo los de la cuenta (CA-3), del más reciente al más antiguo (CA-1). */
export async function listarMisPedidos(idUsuario) {
  const filas = await consultar(`${SELECT_PEDIDO} WHERE p.id_usuario = ? ORDER BY p.fecha_creacion DESC, p.id_pedido DESC`, [idUsuario]);
  return filas.map(aPedido);
}

/**
 * R07 / C09 Detalle de mi pedido con productos, entrega y estado (HU-030 CA-1 y CA-2).
 * HU-030 CA-3: el pedido de otra cuenta responde 403 (acceso no autorizado).
 */
export async function obtenerMiPedido(idUsuario, id) {
  const pedido = await obtenerPedido(id);
  if (pedido.idCliente !== idUsuario) throw errores.sinPermiso('No tienes permiso para ver este pedido.');
  return pedido;
}
