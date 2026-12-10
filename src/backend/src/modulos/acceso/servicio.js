import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { consultar, consultarUno, transaccion } from '../../config/db.js';
import { config } from '../../config/env.js';
import { errores } from '../../comun/errores.js';
import { ROLES } from '../../comun/roles.js';
import { firmarToken, revocarToken } from '../../comun/tokens.js';
import { enviarCorreo } from '../../comun/correo.js';

// RN-04: hash adaptativo con sal (bcrypt, costo 10).
const COSTO_BCRYPT = 10;
export const hashContrasena = (texto) => bcrypt.hash(texto, COSTO_BCRYPT);

// Se compara contra este hash cuando el correo no existe, para que la respuesta
// tarde lo mismo y no delate si la cuenta existe (RN-05 / RN-30).
const HASH_FICTICIO = bcrypt.hashSync('contrasena-ficticia-1', COSTO_BCRYPT);

async function contrasenaCorrecta(texto, hash) {
  try {
    return await bcrypt.compare(texto, hash);
  } catch {
    return false; // hash con formato inválido (por ejemplo los de 02-datos-prueba.sql)
  }
}

/** Roles de un usuario, por nombre. */
export async function rolesDe(idUsuario, conexion) {
  const sql = `SELECT r.nombre FROM usuario_rol ur JOIN rol r ON r.id_rol = ur.id_rol
                WHERE ur.id_usuario = ? ORDER BY r.nombre`;
  const filas = conexion ? (await conexion.execute(sql, [idUsuario]))[0] : await consultar(sql, [idUsuario]);
  return filas.map((f) => f.nombre);
}

async function usuarioPublico(idUsuario) {
  const u = await consultarUno('SELECT id_usuario AS id, nombre, correo FROM usuario WHERE id_usuario = ?', [idUsuario]);
  if (!u) throw errores.noEncontrado('La cuenta no existe.');
  return { ...u, roles: await rolesDe(idUsuario) };
}

async function correoEnUso(correo, excepto = 0) {
  const fila = await consultarUno('SELECT 1 AS hay FROM usuario WHERE correo = ? AND id_usuario <> ?', [correo, excepto]);
  return !!fila;
}

// ---------------------------------------------------------------------------
// HU-001 Registro (RN-01, RN-02, RN-03, RN-04)
// ---------------------------------------------------------------------------
export async function registrar({ nombre, correo, contrasena }) {
  if (await correoEnUso(correo)) {
    throw errores.conflicto('No fue posible crear la cuenta con ese correo. Si ya tienes una cuenta, inicia sesión o recupera tu contraseña.', [
      { campo: 'correo', mensaje: 'Usa otro correo o inicia sesión.' },
    ]);
  }
  const hash = await hashContrasena(contrasena);

  const id = await transaccion(async (cx) => {
    const [rol] = await cx.execute('SELECT id_rol FROM rol WHERE nombre = ?', [ROLES.CLIENTE]);
    if (!rol.length) throw new Error('No existe el rol CLIENTE en la tabla rol');
    const [r] = await cx.execute(
      `INSERT INTO usuario (nombre, correo, contrasena_hash, estado, intentos_fallidos) VALUES (?, ?, ?, 'ACTIVO', 0)`,
      [nombre, correo, hash],
    );
    // RN-03: toda cuenta creada desde el formulario público recibe el rol Cliente.
    await cx.execute('INSERT INTO usuario_rol (id_usuario, id_rol) VALUES (?, ?)', [r.insertId, rol[0].id_rol]);
    return r.insertId;
  });

  const usuario = await usuarioPublico(id);
  return { token: firmarToken(usuario), usuario };
}

// ---------------------------------------------------------------------------
// HU-002 Iniciar sesión (RN-30, RN-31)
// ---------------------------------------------------------------------------
export async function iniciarSesion({ correo, contrasena }) {
  const u = await consultarUno(
    `SELECT id_usuario AS id, contrasena_hash, estado, intentos_fallidos, bloqueado_hasta,
            TIMESTAMPDIFF(SECOND, NOW(), bloqueado_hasta) AS segundos_bloqueo
       FROM usuario WHERE correo = ?`,
    [correo],
  );

  if (!u || u.estado === 'DESACTIVADO') {
    await contrasenaCorrecta(contrasena, HASH_FICTICIO);
    throw errores.credencialesInvalidas();
  }

  if (u.estado === 'BLOQUEADO') {
    if (u.bloqueado_hasta === null) throw errores.credencialesInvalidas();
    if (u.segundos_bloqueo > 0) throw errores.cuentaBloqueada(Math.ceil(u.segundos_bloqueo / 60));
    // El bloqueo temporal ya venció: la cuenta vuelve a estar activa.
    await consultar(
      `UPDATE usuario SET estado = 'ACTIVO', intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id_usuario = ?`,
      [u.id],
    );
  }

  if (!(await contrasenaCorrecta(contrasena, u.contrasena_hash))) {
    // RN-31: a los N intentos fallidos consecutivos se bloquea temporalmente.
    await consultar('UPDATE usuario SET intentos_fallidos = intentos_fallidos + 1 WHERE id_usuario = ?', [u.id]);
    const { intentos_fallidos: intentos } = await consultarUno('SELECT intentos_fallidos FROM usuario WHERE id_usuario = ?', [u.id]);
    if (intentos >= config.login.maxIntentos) {
      await consultar(
        `UPDATE usuario SET estado = 'BLOQUEADO', intentos_fallidos = 0,
                bloqueado_hasta = NOW() + INTERVAL ? MINUTE WHERE id_usuario = ?`,
        [config.login.minutosBloqueo, u.id],
      );
      throw errores.cuentaBloqueada(config.login.minutosBloqueo);
    }
    throw errores.credencialesInvalidas();
  }

  await consultar('UPDATE usuario SET intentos_fallidos = 0 WHERE id_usuario = ?', [u.id]);
  const usuario = await usuarioPublico(u.id);
  if (!usuario.roles.length) throw errores.sinPermiso('Tu cuenta no tiene roles asignados. Comunícate con el administrador.');
  // El inicio de sesión devuelve todos los roles: A02 permite elegir con cuál entrar.
  return { token: firmarToken(usuario), usuario };
}

// ---------------------------------------------------------------------------
// HU-003 Cerrar sesión (RN-32)
// ---------------------------------------------------------------------------
export function cerrarSesion(datosToken) {
  revocarToken(datosToken);
}

// ---------------------------------------------------------------------------
// HU-004 Editar perfil (RN-33)
// ---------------------------------------------------------------------------
export const obtenerPerfil = (idUsuario) => usuarioPublico(idUsuario);

export async function actualizarPerfil(idUsuario, { nombre, correo }) {
  if (await correoEnUso(correo, idUsuario)) {
    throw errores.conflicto('Ese correo ya está registrado en otra cuenta.', [
      { campo: 'correo', mensaje: 'Ese correo ya está registrado en otra cuenta.' },
    ]);
  }
  await consultar('UPDATE usuario SET nombre = ?, correo = ? WHERE id_usuario = ?', [nombre, correo, idUsuario]);
  return usuarioPublico(idUsuario);
}

export async function cambiarContrasena(idUsuario, { actual, nueva }) {
  const u = await consultarUno('SELECT contrasena_hash FROM usuario WHERE id_usuario = ?', [idUsuario]);
  if (!u || !(await contrasenaCorrecta(actual, u.contrasena_hash))) {
    throw errores.validacion([{ campo: 'actual', mensaje: 'La contraseña actual no es correcta.' }]);
  }
  await consultar('UPDATE usuario SET contrasena_hash = ? WHERE id_usuario = ?', [await hashContrasena(nueva), idUsuario]);
}

// ---------------------------------------------------------------------------
// HU-005 Recuperar contraseña (RN-05, RN-34, RN-35)
// ---------------------------------------------------------------------------
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

/**
 * Siempre responde igual, exista o no el correo (RN-05). Si existe y la cuenta
 * no está desactivada, genera un enlace de un solo uso que vence en 30 minutos.
 * Devuelve el enlace solo para que el entorno de desarrollo pueda mostrarlo.
 */
export async function solicitarRecuperacion({ correo }) {
  const u = await consultarUno(`SELECT id_usuario AS id, nombre, estado FROM usuario WHERE correo = ?`, [correo]);
  if (!u || u.estado === 'DESACTIVADO') return null;

  // Límite por cuenta: máximo N enlaces por hora y una espera entre solicitudes. Si se
  // supera no se crea enlace, pero la respuesta es la misma (RN-05: no revela nada).
  const reciente = await consultarUno(
    `SELECT COUNT(*) AS enlaces, TIMESTAMPDIFF(SECOND, MAX(fecha_generacion), NOW()) AS segundos
       FROM recuperacion_contrasena
      WHERE id_usuario = ? AND fecha_generacion > NOW() - INTERVAL 1 HOUR`,
    [u.id],
  );
  if (
    reciente.enlaces >= config.recuperacion.maxPorHora ||
    (reciente.segundos !== null && reciente.segundos < config.recuperacion.esperaSegundos)
  ) {
    return null;
  }

  const token = crypto.randomBytes(32).toString('hex');
  await transaccion(async (cx) => {
    // Un enlace nuevo invalida los anteriores que no se usaron.
    await cx.execute('UPDATE recuperacion_contrasena SET utilizado = TRUE WHERE id_usuario = ? AND utilizado = FALSE', [u.id]);
    await cx.execute(
      `INSERT INTO recuperacion_contrasena (id_usuario, token, fecha_generacion, fecha_expiracion, utilizado)
       VALUES (?, ?, NOW(), NOW() + INTERVAL ? MINUTE, FALSE)`,
      [u.id, hashToken(token), config.recuperacion.minutos],
    );
  });

  const enlace = `${config.urlFrontend}/restablecer-contrasena?token=${token}`;
  await enviarCorreo({
    para: correo,
    asunto: 'Recupera tu contraseña de Aroma de Rosas',
    texto: `Hola, ${u.nombre}.\nPara crear una nueva contraseña abre este enlace (vence en ${config.recuperacion.minutos} minutos y solo se puede usar una vez):\n${enlace}`,
  });
  return enlace;
}

async function recuperacionVigente(token, cx) {
  const sql = `SELECT id_recuperacion, id_usuario FROM recuperacion_contrasena
                WHERE token = ? AND utilizado = FALSE AND fecha_expiracion > NOW()`;
  const fila = cx ? (await cx.execute(sql + ' FOR UPDATE', [hashToken(token)]))[0][0] : await consultarUno(sql, [hashToken(token)]);
  // A09: el mismo mensaje para enlace vencido, usado o inexistente.
  if (!fila) throw errores.reglaNegocio('El enlace de recuperación no es válido o ya venció. Solicita uno nuevo.', 'ENLACE_INVALIDO');
  return fila;
}

export async function validarEnlace(token) {
  await recuperacionVigente(token);
}

export async function restablecerContrasena({ token, contrasena }) {
  const hash = await hashContrasena(contrasena);
  await transaccion(async (cx) => {
    const fila = await recuperacionVigente(token, cx);
    // RN-35: un solo uso.
    await cx.execute('UPDATE recuperacion_contrasena SET utilizado = TRUE WHERE id_recuperacion = ?', [fila.id_recuperacion]);
    // Cambiar la contraseña también levanta un bloqueo temporal.
    await cx.execute(
      `UPDATE usuario SET contrasena_hash = ?, intentos_fallidos = 0,
              estado = IF(estado = 'BLOQUEADO', 'ACTIVO', estado), bloqueado_hasta = NULL
        WHERE id_usuario = ?`,
      [hash, fila.id_usuario],
    );
  });
}
