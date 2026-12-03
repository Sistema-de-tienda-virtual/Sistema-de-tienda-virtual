/**
 * Nombres de los roles tal como están en la tabla `rol`.
 * EMPLEADO lo agrega el script 04-rol-empleado.sql.
 */
export const ROLES = Object.freeze({
  ADMINISTRADOR: 'ADMINISTRADOR',
  CLIENTE: 'CLIENTE',
  EMPLEADO: 'EMPLEADO',
  REPARTIDOR: 'REPARTIDOR',
});

/** Roles que el administrador puede asignar a una cuenta del personal (HU-006). */
export const ROLES_PERSONAL = Object.freeze([ROLES.ADMINISTRADOR, ROLES.EMPLEADO, ROLES.REPARTIDOR]);
