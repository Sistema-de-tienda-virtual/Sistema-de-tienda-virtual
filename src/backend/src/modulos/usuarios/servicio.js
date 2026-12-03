import { consultar, consultarUno, transaccion } from '../../config/db.js';
import { errores } from '../../comun/errores.js';
import { ROLES, ROLES_PERSONAL } from '../../comun/roles.js';
import { hashContrasena } from '../acceso/servicio.js';

const SELECT_USUARIO = `
  SELECT u.id_usuario AS id, u.nombre, u.correo, u.estado, u.bloqueado_hasta AS bloqueadoHasta,
         GROUP_CONCAT(r.nombre ORDER BY r.nombre SEPARATOR ',') AS roles
    FROM usuario u
    LEFT JOIN usuario_rol ur ON ur.id_usuario = u.id_usuario
    LEFT JOIN rol r ON r.id_rol = ur.id_rol`;

const aUsuario = (fila) => ({ ...fila, roles: fila.roles ? fila.roles.split(',') : [] });

/** AD50 Listado. Lo usa también el módulo pedidos para elegir repartidor (rol=REPARTIDOR&estado=ACTIVO). */
export async function listar({ busqueda, rol, estado, tipo }) {
  const condiciones = [];
  const parametros = [];
  if (busqueda) {
    condiciones.push('(u.nombre LIKE ? OR u.correo LIKE ?)');
    parametros.push(`%${busqueda}%`, `%${busqueda}%`);
  }
  if (estado) {
    condiciones.push('u.estado = ?');
    parametros.push(estado);
  }
  if (rol) {
    condiciones.push('EXISTS (SELECT 1 FROM usuario_rol x JOIN rol y ON y.id_rol = x.id_rol WHERE x.id_usuario = u.id_usuario AND y.nombre = ?)');
    parametros.push(rol);
  } else if (tipo === 'personal') {
    condiciones.push(`EXISTS (SELECT 1 FROM usuario_rol x JOIN rol y ON y.id_rol = x.id_rol
                               WHERE x.id_usuario = u.id_usuario AND y.nombre <> 'CLIENTE')`);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const filas = await consultar(`${SELECT_USUARIO} ${donde} GROUP BY u.id_usuario ORDER BY u.nombre`, parametros);
  return filas.map(aUsuario);
}

/** AD52 Detalle. */
export async function obtener(id) {
  const fila = await consultarUno(`${SELECT_USUARIO} WHERE u.id_usuario = ? GROUP BY u.id_usuario`, [id]);
  if (!fila) throw errores.noEncontrado('La cuenta no existe.');
  return aUsuario(fila);
}

export async function listarRoles() {
  return consultar('SELECT id_rol AS id, nombre, descripcion FROM rol ORDER BY nombre');
}

async function idsDeRoles(cx, nombres) {
  const [filas] = await cx.query('SELECT id_rol, nombre FROM rol WHERE nombre IN (?)', [nombres]);
  const faltantes = nombres.filter((n) => !filas.some((f) => f.nombre === n));
  if (faltantes.length) {
    throw errores.reglaNegocio(`El rol ${faltantes.join(', ')} no existe en la base de datos. Ejecute 04-rol-empleado.sql.`);
  }
  return filas.map((f) => f.id_rol);
}

/** AD51 Crear cuenta del equipo. HU-006, RN-06 (solo el administrador), RN-G6 (varios roles). */
export async function crear({ nombre, correo, contrasena, roles }) {
  const existe = await consultarUno('SELECT 1 AS hay FROM usuario WHERE correo = ?', [correo]);
  if (existe) {
    // AD54 Correo duplicado. Aquí sí se informa: lo ve el administrador, no un visitante.
    throw errores.conflicto('Ya existe una cuenta con ese correo.', [{ campo: 'correo', mensaje: 'Ya existe una cuenta con ese correo.' }]);
  }
  const hash = await hashContrasena(contrasena);
  const id = await transaccion(async (cx) => {
    const ids = await idsDeRoles(cx, roles);
    const [r] = await cx.execute(
      `INSERT INTO usuario (nombre, correo, contrasena_hash, estado, intentos_fallidos) VALUES (?, ?, ?, 'ACTIVO', 0)`,
      [nombre, correo, hash],
    );
    for (const idRol of ids) await cx.execute('INSERT INTO usuario_rol (id_usuario, id_rol) VALUES (?, ?)', [r.insertId, idRol]);
    return r.insertId;
  });
  return obtener(id);
}

/**
 * Reemplaza los roles del personal de una cuenta. El rol CLIENTE no se toca:
 * si la persona también compra en la tienda, lo conserva.
 */
export async function cambiarRoles(id, { roles }, idAdministrador) {
  const actual = await obtener(id);
  if (id === idAdministrador && actual.roles.includes(ROLES.ADMINISTRADOR) && !roles.includes(ROLES.ADMINISTRADOR)) {
    throw errores.reglaNegocio('No puedes quitarte a ti mismo el rol de administrador.');
  }
  await transaccion(async (cx) => {
    const ids = await idsDeRoles(cx, roles);
    await cx.query(
      `DELETE ur FROM usuario_rol ur JOIN rol r ON r.id_rol = ur.id_rol WHERE ur.id_usuario = ? AND r.nombre IN (?)`,
      [id, ROLES_PERSONAL],
    );
    for (const idRol of ids) await cx.execute('INSERT INTO usuario_rol (id_usuario, id_rol) VALUES (?, ?)', [id, idRol]);
  });
  return obtener(id);
}

/** AD53 Desactivar o reactivar una cuenta del personal (RN-06). */
export async function cambiarEstado(id, { estado }, idAdministrador) {
  const actual = await obtener(id);
  if (!actual.roles.some((r) => ROLES_PERSONAL.includes(r))) {
    throw errores.reglaNegocio('Solo se pueden activar o desactivar cuentas del personal.');
  }
  if (id === idAdministrador && estado === 'DESACTIVADO') {
    throw errores.reglaNegocio('No puedes desactivar tu propia cuenta.');
  }
  // Reactivar también levanta un bloqueo temporal pendiente.
  await consultar(
    'UPDATE usuario SET estado = ?, intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id_usuario = ?',
    [estado, id],
  );
  return obtener(id);
}
