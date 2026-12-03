import { z } from 'zod';
import { contrasena, correo, texto } from '../../comun/validar.js';
import { ROLES_PERSONAL } from '../../comun/roles.js';

const roles = z
  .array(z.enum(ROLES_PERSONAL, { errorMap: () => ({ message: 'Rol no válido.' }) }), {
    required_error: 'Selecciona al menos un rol.',
  })
  .min(1, 'Selecciona al menos un rol.')
  .transform((lista) => [...new Set(lista)]);

/** AD51 Crear cuenta del equipo. HU-006. */
export const crear = z.object({
  nombre: texto('El nombre', { max: 120 }),
  correo,
  contrasena,
  roles,
});

/** AD52 Cambiar roles (RN-G6: una cuenta puede tener varios). */
export const cambiarRoles = z.object({ roles });

/** AD53 Activar o desactivar. */
export const cambiarEstado = z.object({
  estado: z.enum(['ACTIVO', 'DESACTIVADO'], { errorMap: () => ({ message: 'Estado no válido.' }) }),
});

export const filtros = z.object({
  busqueda: z.string().trim().max(100).optional(),
  rol: z.enum(['ADMINISTRADOR', 'CLIENTE', 'EMPLEADO', 'REPARTIDOR']).optional(),
  estado: z.enum(['ACTIVO', 'DESACTIVADO', 'BLOQUEADO']).optional(),
  /** personal = cuentas con algún rol distinto de CLIENTE (por defecto). todos = incluye clientes. */
  tipo: z.enum(['personal', 'todos']).default('personal'),
});
