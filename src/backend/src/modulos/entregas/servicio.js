import { consultar, consultarUno, transaccion } from '../../config/db.js';
import { errores } from '../../comun/errores.js';
import { codigoPedido } from '../pedidos/formato.js';
import { motivoRechazoTransicion } from '../pedidos/estados.js';
import { registrarCambioEstado } from '../pedidos/servicio.js';

/**
 * Lo que el repartidor necesita para entregar (HU-035 CA-1): destinatario, dirección,
 * fecha, franja y estado. No incluye datos de la cuenta del cliente.
 */
const SELECT_ENTREGA = `
  SELECT p.id_pedido AS id, p.estado, p.nombre_destinatario AS destinatario, p.dedicatoria,
         p.fecha_entrega AS fechaEntrega, f.hora_inicio AS horaInicio, f.hora_fin AS horaFin,
         p.fecha_hora_entrega_real AS fechaHoraEntregaReal,
         d.direccion, d.barrio, d.ciudad, d.referencia, z.nombre AS zona
    FROM pedido p
    JOIN franja_horaria f ON f.id_franja_horaria = p.id_franja_horaria
    LEFT JOIN direccion_entrega d ON d.id_pedido = p.id_pedido
    LEFT JOIN zona z ON z.id_zona = d.id_zona`;

const ESTADOS_VISTA = {
  // D02: lo que tiene pendiente por entregar.
  activas: ['EN_PREPARACION', 'EN_CAMINO'],
  // D04: lo que ya entregó o no pudo entregar (HU-036 CA-4).
  historial: ['ENTREGADO', 'NO_ENTREGADO'],
};

function aEntrega({ direccion, barrio, ciudad, referencia, zona, ...resto }) {
  return {
    ...resto,
    codigo: codigoPedido(resto.id),
    entrega: direccion === null ? null : { direccion, barrio, ciudad, referencia, zona },
  };
}

/**
 * D02 Mis entregas y D04 Historial. RN-26 / HU-035 CA-3: solo los pedidos asignados a este
 * repartidor. Las activas van en el orden en que hay que entregarlas; el historial, de la
 * más reciente a la más antigua.
 */
export async function listarEntregas(idRepartidor, { vista }) {
  const estados = ESTADOS_VISTA[vista];
  const orden = vista === 'activas'
    ? 'p.fecha_entrega, f.hora_inicio, p.id_pedido'
    : 'p.fecha_hora_entrega_real DESC, p.id_pedido DESC';
  const filas = await consultar(
    `${SELECT_ENTREGA} WHERE p.id_repartidor = ? AND p.estado IN (${estados.map(() => '?').join(', ')}) ORDER BY ${orden}`,
    [idRepartidor, ...estados],
  );
  return filas.map(aEntrega);
}

/**
 * D03 Detalle de la entrega con los productos a llevar. Un pedido de otro repartidor
 * responde 404, igual que uno inexistente, para no revelar pedidos ajenos (RN-26).
 */
export async function obtenerEntrega(idRepartidor, id) {
  const fila = await consultarUno(`${SELECT_ENTREGA} WHERE p.id_pedido = ? AND p.id_repartidor = ?`, [id, idRepartidor]);
  if (!fila) throw errores.noEncontrado('La entrega no existe o no está asignada a ti.');
  const items = await consultar(
    `SELECT pr.nombre, ip.cantidad FROM item_pedido ip
       JOIN producto pr ON pr.id_producto = ip.id_producto
      WHERE ip.id_pedido = ? ORDER BY ip.id_item_pedido`,
    [id],
  );
  return { ...aEntrega(fila), items };
}

/**
 * HU-036: el repartidor marca En camino (CA-1), Entregado (CA-2) o No entregado con motivo (CA-4) solo en sus pedidos
 * (CA-3, RN-26). Sigue el mismo ciclo que el administrador (RN-29) y al marcar Entregado
 * guarda la fecha y hora real (RN-27).
 */
export async function cambiarEstado(idRepartidor, id, { estado, motivo }) {
  await transaccion(async (cx) => {
    const [filas] = await cx.execute('SELECT estado, id_repartidor FROM pedido WHERE id_pedido = ? FOR UPDATE', [id]);
    if (!filas.length || filas[0].id_repartidor !== idRepartidor) {
      throw errores.noEncontrado('La entrega no existe o no está asignada a ti.');
    }
    const actual = filas[0].estado;
    const rechazo = motivoRechazoTransicion(actual, estado, { tieneRepartidor: true });
    if (rechazo) throw errores.reglaNegocio(rechazo);
    // Mismo registro que el administrador: estado, fecha real e historial con el motivo.
    await registrarCambioEstado(cx, { idPedido: id, actual, nuevo: estado, motivo, idUsuario: idRepartidor });
  });
  return obtenerEntrega(idRepartidor, id);
}
