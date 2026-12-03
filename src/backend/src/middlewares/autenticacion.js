import { consultarUno, consultar } from '../config/db.js';
import { errores } from '../comun/errores.js';
import { verificarToken } from '../comun/tokens.js';

/**
 * Middleware común de autenticación (plan Fase 6, regla 3.4.4 y sección 6).
 * Todos los módulos lo usan; nadie escribe su propia verificación de sesión.
 *
 * Deja en `req.usuario`: { id, nombre, correo, roles: ['CLIENTE', ...] }
 * y en `req.token` los datos del JWT (para cerrar sesión).
 *
 * Además de validar el token consulta la base de datos: si la cuenta fue
 * desactivada o le quitaron un rol, el cambio aplica de inmediato.
 */
export async function autenticar(req, _res, next) {
  const cabecera = req.get('authorization') ?? '';
  const [tipo, token] = cabecera.split(' ');
  if (tipo !== 'Bearer' || !token) return next(errores.noAutenticado());

  let datos;
  try {
    datos = verificarToken(token);
  } catch (error) {
    if (error.name === 'TokenExpiredError') return next(errores.sesionExpirada());
    return next(errores.noAutenticado('Tu sesión no es válida. Inicia sesión de nuevo.'));
  }

  const usuario = await consultarUno(
    'SELECT id_usuario AS id, nombre, correo, estado FROM usuario WHERE id_usuario = ?',
    [Number(datos.sub)],
  );
  if (!usuario || usuario.estado !== 'ACTIVO') {
    return next(errores.noAutenticado('Tu cuenta no está activa. Inicia sesión de nuevo.'));
  }

  const roles = await consultar(
    `SELECT r.nombre FROM usuario_rol ur JOIN rol r ON r.id_rol = ur.id_rol
      WHERE ur.id_usuario = ? ORDER BY r.nombre`,
    [usuario.id],
  );

  req.usuario = { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, roles: roles.map((r) => r.nombre) };
  req.token = datos;
  next();
}

/**
 * Exige que el usuario autenticado tenga al menos uno de los roles indicados.
 * Debe ir después de `autenticar`.
 *
 *   router.get('/admin/x', autenticar, requerirRol(ROLES.ADMINISTRADOR), controlador)
 */
export function requerirRol(...permitidos) {
  return (req, _res, next) => {
    if (!req.usuario) return next(errores.noAutenticado());
    const tieneRol = req.usuario.roles.some((rol) => permitidos.includes(rol));
    if (!tieneRol) return next(errores.sinPermiso());
    next();
  };
}
