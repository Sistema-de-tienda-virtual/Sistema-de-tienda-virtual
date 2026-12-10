import { consultar, consultarUno, pool, transaccion } from '../../config/db.js';
import { ErrorApi, errores } from '../../comun/errores.js';
import { ROLES } from '../../comun/roles.js';
import { adquirirBloqueoCarrito, leerParaCheckout, liberarBloqueoCarrito, vaciar } from '../carrito/servicio.js';
import { descontarStock, devolverStock } from '../inventario/servicio.js';
import { registrarPago } from '../pagos/servicio.js';
import { itemsDelPedido, mensajeFranja } from './checkout.js';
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
         p.telefono_destinatario AS telefonoDestinatario,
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

/** Estados que el personal de tienda prepara (E02, HU-033). */
export const ESTADOS_POR_PREPARAR = ['CONFIRMADO', 'EN_PREPARACION'];

/**
 * E02 Pedidos por preparar: confirmados o en preparación, primero los de entrega más
 * cercana. Cada pedido trae un resumen de sus productos para la tabla.
 */
export async function listarPorPreparar({ estado, busqueda }) {
  const condiciones = [`p.estado IN (${ESTADOS_POR_PREPARAR.map(() => '?').join(', ')})`];
  const parametros = [...ESTADOS_POR_PREPARAR];
  if (estado) {
    condiciones.push('p.estado = ?');
    parametros.push(estado);
  }
  if (busqueda) {
    const { id, patron } = interpretarBusqueda(busqueda);
    condiciones.push('(p.id_pedido = ? OR p.nombre_comprador LIKE ? OR p.nombre_destinatario LIKE ? OR u.nombre LIKE ?)');
    parametros.push(id ?? 0, patron, patron, patron);
  }
  const filas = await consultar(
    `${SELECT_PEDIDO} WHERE ${condiciones.join(' AND ')} ORDER BY p.fecha_entrega, f.hora_inicio, p.id_pedido`,
    parametros,
  );
  if (!filas.length) return [];

  const ids = filas.map((f) => f.id);
  const items = await consultar(
    `SELECT ip.id_pedido AS idPedido, pr.nombre, ip.cantidad
       FROM item_pedido ip JOIN producto pr ON pr.id_producto = ip.id_producto
      WHERE ip.id_pedido IN (${ids.map(() => '?').join(', ')})
      ORDER BY ip.id_pedido, ip.id_item_pedido`,
    ids,
  );
  const productos = new Map();
  for (const { idPedido, nombre, cantidad } of items) {
    productos.set(idPedido, [...(productos.get(idPedido) ?? []), cantidad > 1 ? `${nombre} ×${cantidad}` : nombre]);
  }
  return filas.map((f) => ({ ...aPedido(f), productos: (productos.get(f.id) ?? []).join(', ') }));
}

/** E02: un pedido por preparar con sus productos. Los de otros estados no son del personal. */
export async function obtenerPorPreparar(id) {
  const pedido = await obtenerPedido(id);
  if (!ESTADOS_POR_PREPARAR.includes(pedido.estado)) throw errores.noEncontrado('El pedido no está pendiente de preparación.');
  return pedido;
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
  // HU-033 CA-1: cada cambio con su fecha y hora, quién lo hizo y el motivo (script 05).
  const historial = await consultar(
    `SELECT h.estado_anterior AS estadoAnterior, h.estado_nuevo AS estadoNuevo, h.motivo,
            h.fecha_hora AS fechaHora, u.nombre AS usuario
       FROM historial_estado_pedido h
       JOIN usuario u ON u.id_usuario = h.id_usuario
      WHERE h.id_pedido = ?
      ORDER BY h.fecha_hora, h.id_historial`,
    [id],
  );
  return { ...aPedido(fila), items, historial };
}

// ---------------------------------------------------------------------------
// Cambio de estado: HU-033
// ---------------------------------------------------------------------------

/**
 * Guarda un cambio de estado ya validado, dentro de la transacción de quien lo llama
 * (administrador o repartidor) y con el pedido bloqueado con FOR UPDATE:
 * - al marcar ENTREGADO guarda la fecha y hora real (ck_pedido_entrega_real);
 * - registra quién, cuándo, de qué estado a cuál y el motivo (HU-033 CA-1 y CA-3, script 05);
 * - al cancelar devuelve al inventario lo que el pedido descontó (RN-23).
 */
export async function registrarCambioEstado(cx, { idPedido, actual, nuevo, motivo, idUsuario }) {
  await cx.execute(
    `UPDATE pedido SET estado = ?, fecha_hora_entrega_real = ${nuevo === 'ENTREGADO' ? 'NOW()' : 'NULL'} WHERE id_pedido = ?`,
    [nuevo, idPedido],
  );
  await cx.execute(
    `INSERT INTO historial_estado_pedido (id_pedido, id_usuario, estado_anterior, estado_nuevo, motivo)
     VALUES (?, ?, ?, ?, ?)`,
    [idPedido, idUsuario, actual, nuevo, motivo ?? null],
  );
  if (nuevo === 'CANCELADO') await devolverStock(cx, { idPedido, idUsuario, codigo: codigoPedido(idPedido) });
}

/**
 * AD13 Cambiar estado. Respeta el ciclo (RN-29, AD16). El pedido se bloquea con
 * FOR UPDATE para que dos cambios simultáneos no se salten el ciclo.
 */
export async function cambiarEstado(id, { estado, motivo }, idUsuario) {
  await transaccion(async (cx) => {
    const [filas] = await cx.execute('SELECT estado, id_repartidor FROM pedido WHERE id_pedido = ? FOR UPDATE', [id]);
    if (!filas.length) throw errores.noEncontrado('El pedido no existe.');
    const actual = filas[0].estado;
    const rechazo = motivoRechazoTransicion(actual, estado, { tieneRepartidor: filas[0].id_repartidor !== null });
    if (rechazo) throw errores.reglaNegocio(rechazo);
    await registrarCambioEstado(cx, { idPedido: id, actual, nuevo: estado, motivo, idUsuario });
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

// ---------------------------------------------------------------------------
// AD70 Configuración de entregas: zonas de cobertura y franjas (RN-23, RN-24)
// No se borran: zona y franja_horaria tienen pedidos con FK RESTRICT, así que
// se desactivan. Lo inactivo deja de ofrecerse en el checkout (GET /zonas, /franjas).
// ---------------------------------------------------------------------------

/** Pedidos por entregar (de hoy en adelante, sin cancelar ni entregar). */
const PENDIENTES = "p.estado NOT IN ('ENTREGADO', 'CANCELADO') AND p.fecha_entrega >= CURRENT_DATE";

const SELECT_ZONA = `
  SELECT z.id_zona AS id, z.nombre, z.estado,
         (SELECT COUNT(*) FROM direccion_entrega d JOIN pedido p ON p.id_pedido = d.id_pedido
           WHERE d.id_zona = z.id_zona AND ${PENDIENTES}) AS pedidosPendientes
    FROM zona z`;

const SELECT_FRANJA = `
  SELECT f.id_franja_horaria AS id, f.hora_inicio AS horaInicio, f.hora_fin AS horaFin,
         f.cupo_maximo AS cupoMaximo, f.estado,
         (SELECT COUNT(*) FROM pedido p WHERE p.id_franja_horaria = f.id_franja_horaria AND ${PENDIENTES}) AS pedidosPendientes
    FROM franja_horaria f`;

export const listarZonasAdmin = () => consultar(`${SELECT_ZONA} ORDER BY z.nombre`);

async function obtenerZona(id) {
  const zona = await consultarUno(`${SELECT_ZONA} WHERE z.id_zona = ?`, [id]);
  if (!zona) throw errores.noEncontrado('La zona no existe.');
  return zona;
}

async function nombreZonaLibre(nombre, excepto = 0) {
  // La collation ai_ci hace que «Norte» y «norte» cuenten como el mismo nombre.
  if (await consultarUno('SELECT 1 AS hay FROM zona WHERE nombre = ? AND id_zona <> ?', [nombre, excepto])) {
    throw errores.conflicto('Ya existe una zona con ese nombre.', [{ campo: 'nombre', mensaje: 'Ya existe una zona con ese nombre.' }]);
  }
}

export async function crearZona({ nombre }) {
  await nombreZonaLibre(nombre);
  const [r] = await transaccion((cx) => cx.execute("INSERT INTO zona (nombre, estado) VALUES (?, 'ACTIVA')", [nombre]));
  return obtenerZona(r.insertId);
}

export async function editarZona(id, { nombre, estado }) {
  await obtenerZona(id);
  await nombreZonaLibre(nombre, id);
  await consultar('UPDATE zona SET nombre = ?, estado = ? WHERE id_zona = ?', [nombre, estado, id]);
  return obtenerZona(id);
}

export const listarFranjasAdmin = () => consultar(`${SELECT_FRANJA} ORDER BY f.hora_inicio, f.hora_fin`);

async function obtenerFranja(id) {
  const franja = await consultarUno(`${SELECT_FRANJA} WHERE f.id_franja_horaria = ?`, [id]);
  if (!franja) throw errores.noEncontrado('La franja no existe.');
  return franja;
}

/**
 * Una franja activa no puede cruzarse con otra activa: el cliente vería dos opciones para
 * la misma hora y el cupo dejaría de ser claro. Las horas exactas tampoco se repiten,
 * aunque la otra esté inactiva (uq_franja_horas).
 */
async function validarHorario({ horaInicio, horaFin, estado = 'ACTIVA' }, excepto = 0) {
  const igual = await consultarUno(
    'SELECT 1 AS hay FROM franja_horaria WHERE hora_inicio = ? AND hora_fin = ? AND id_franja_horaria <> ?',
    [horaInicio, horaFin, excepto],
  );
  if (igual) {
    const mensaje = 'Ya existe una franja con ese horario; actívala o edítala.';
    throw errores.conflicto(mensaje, [{ campo: 'horaInicio', mensaje }]);
  }
  if (estado !== 'ACTIVA') return;
  const cruce = await consultarUno(
    `SELECT hora_inicio AS horaInicio, hora_fin AS horaFin FROM franja_horaria
      WHERE estado = 'ACTIVA' AND id_franja_horaria <> ? AND hora_inicio < ? AND hora_fin > ?`,
    [excepto, horaFin, horaInicio],
  );
  if (cruce) {
    const mensaje = `Se cruza con la franja ${cruce.horaInicio.slice(0, 5)} – ${cruce.horaFin.slice(0, 5)}.`;
    throw errores.conflicto(mensaje, [{ campo: 'horaInicio', mensaje }]);
  }
}

export async function crearFranja(datos) {
  await validarHorario(datos);
  const [r] = await transaccion((cx) =>
    cx.execute(
      "INSERT INTO franja_horaria (hora_inicio, hora_fin, cupo_maximo, estado) VALUES (?, ?, ?, 'ACTIVA')",
      [datos.horaInicio, datos.horaFin, datos.cupoMaximo],
    ),
  );
  return obtenerFranja(r.insertId);
}

/** Bajar el cupo no toca pedidos ya confirmados: solo limita los nuevos (RN-24). */
export async function editarFranja(id, datos) {
  await obtenerFranja(id);
  await validarHorario(datos, id);
  await consultar(
    'UPDATE franja_horaria SET hora_inicio = ?, hora_fin = ?, cupo_maximo = ?, estado = ? WHERE id_franja_horaria = ?',
    [datos.horaInicio, datos.horaFin, datos.cupoMaximo, datos.estado, id],
  );
  return obtenerFranja(id);
}

// ---------------------------------------------------------------------------
// Checkout: HU-023, HU-024, HU-025 y HU-026
// ---------------------------------------------------------------------------

/** 422 con el campo del formulario que hay que corregir. */
const rechazoEnCampo = (campo, mensaje) => new ErrorApi(422, 'REGLA_NEGOCIO', mensaje, [{ campo, mensaje }]);

/**
 * Bloqueo del carrito + transacción, según el contrato del módulo carrito (README,
 * «Orden de ejecución»): el bloqueo se toma ANTES de la transacción en la misma
 * conexión y se libera después del COMMIT o ROLLBACK. Si el estado de la conexión
 * queda incierto, se descarta en vez de devolverla al pool.
 */
async function conCarritoBloqueado(idUsuario, trabajo) {
  const conexion = await pool.getConnection();
  let reutilizable = false;
  let transaccionTerminada = false;
  try {
    if (!(await adquirirBloqueoCarrito(conexion, idUsuario))) {
      reutilizable = true;
      throw new ErrorApi(409, 'CARRITO_OCUPADO', 'Tu carrito se está actualizando. Intenta de nuevo en unos segundos.');
    }
    await conexion.beginTransaction();
    let resultado;
    try {
      resultado = await trabajo(conexion);
    } catch (error) {
      await conexion.rollback();
      transaccionTerminada = true;
      throw error;
    }
    await conexion.commit();
    transaccionTerminada = true;
    return resultado;
  } finally {
    try {
      if (transaccionTerminada) reutilizable = await liberarBloqueoCarrito(conexion, idUsuario);
    } catch (error) {
      console.error('No se pudo liberar el bloqueo del carrito', error);
    } finally {
      if (reutilizable) conexion.release();
      else conexion.destroy();
    }
  }
}

/**
 * HU-026 Confirmar el pedido. Todo en una sola transacción (sección 6 del plan):
 *  1. lee el carrito con precio y promoción vigentes (carrito: CARRITO_VACIO, STOCK_INSUFICIENTE…);
 *  2. valida la zona activa (HU-023 CA-4, RN-23) y la franja activa, con cupo y sin empezar
 *     (HU-024, RN-24, RN-G1); la franja se bloquea con FOR UPDATE para que dos compras no
 *     tomen el último cupo a la vez;
 *  3. guarda el pedido CONFIRMADO, la dirección, los ítems con el precio congelado (RN-13) y
 *     el primer registro del historial;
 *  4. descuenta el stock (inventario, HU-038) y registra el pago (pagos, HU-028);
 *  5. vacía el carrito.
 * Si cualquier paso falla no se guarda nada y el carrito queda como estaba (HU-026 CA-2 y CA-3).
 */
export async function crearPedido(idUsuario, datos) {
  const idPedido = await conCarritoBloqueado(idUsuario, async (cx) => {
    const carrito = await leerParaCheckout(cx, idUsuario);

    const [zonas] = await cx.execute("SELECT 1 AS hay FROM zona WHERE id_zona = ? AND estado = 'ACTIVA'", [datos.idZona]);
    if (!zonas.length) throw rechazoEnCampo('idZona', 'No hay cobertura de entrega en esa zona.');

    const [franjas] = await cx.execute(
      'SELECT hora_inicio AS horaInicio, cupo_maximo AS cupoMaximo, estado FROM franja_horaria WHERE id_franja_horaria = ? FOR UPDATE',
      [datos.idFranja],
    );
    if (!franjas.length) throw rechazoEnCampo('idFranja', 'La franja elegida no existe.');
    const [[{ ocupados }]] = await cx.execute(
      "SELECT COUNT(*) AS ocupados FROM pedido WHERE id_franja_horaria = ? AND fecha_entrega = ? AND estado <> 'CANCELADO'",
      [datos.idFranja, datos.fechaEntrega],
    );
    const franja = franjas[0];
    const problemaFranja = mensajeFranja({
      estado: franja.estado,
      ...disponibilidadFranja({ ...franja, ocupados: Number(ocupados) }, datos.fechaEntrega, ahoraLocal()),
    });
    if (problemaFranja) throw rechazoEnCampo('idFranja', problemaFranja);

    const [[cuenta]] = await cx.execute('SELECT nombre FROM usuario WHERE id_usuario = ?', [idUsuario]);
    const total = Number(carrito.total);
    const [r] = await cx.execute(
      `INSERT INTO pedido (id_usuario, id_franja_horaria, nombre_comprador, nombre_destinatario,
                           telefono_destinatario, fecha_entrega, dedicatoria, estado, total)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'CONFIRMADO', ?)`,
      [
        idUsuario,
        datos.idFranja,
        cuenta.nombre,
        // HU-023 CA-1 y CA-2 / RN-G2: comprador y destinatario se guardan por separado.
        datos.paraOtraPersona ? datos.nombreDestinatario : cuenta.nombre,
        datos.telefonoDestinatario,
        datos.fechaEntrega,
        datos.dedicatoria,
        total,
      ],
    );
    const id = r.insertId;
    await cx.execute(
      'INSERT INTO direccion_entrega (id_pedido, id_zona, direccion, barrio, ciudad, referencia) VALUES (?, ?, ?, ?, ?, ?)',
      [id, datos.idZona, datos.direccion, datos.barrio, datos.ciudad, datos.referencia],
    );
    const items = itemsDelPedido(carrito);
    for (const item of items) {
      await cx.execute(
        'INSERT INTO item_pedido (id_pedido, id_producto, cantidad, precio_unitario) VALUES (?, ?, ?, ?)',
        [id, item.idProducto, item.cantidad, item.precioUnitario],
      );
    }
    await cx.execute(
      "INSERT INTO historial_estado_pedido (id_pedido, id_usuario, estado_anterior, estado_nuevo) VALUES (?, ?, NULL, 'CONFIRMADO')",
      [id, idUsuario],
    );

    await descontarStock(cx, { idPedido: id, idUsuario, items: items.map(({ idProducto, cantidad }) => ({ idProducto, cantidad })) });
    await registrarPago(cx, { idPedido: id, monto: total, metodo: datos.metodoPago });
    await vaciar(cx, idUsuario);
    return id;
  });
  return obtenerPedido(idPedido);
}
