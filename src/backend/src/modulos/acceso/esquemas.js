import { z } from 'zod';
import { contrasena, correo, texto } from '../../comun/validar.js';

const nombre = texto('El nombre', { min: 1, max: 120 });

/** HU-001 / A03 */
export const registro = z
  .object({
    nombre,
    correo,
    contrasena,
    confirmacion: z.string({ required_error: 'Confirma la contraseña.' }),
  })
  .refine((d) => d.contrasena === d.confirmacion, {
    path: ['confirmacion'],
    message: 'Las contraseñas no coinciden.',
  });

/** HU-002 / A01. No se valida el formato de la contraseña: solo que venga. */
export const login = z.object({
  correo,
  contrasena: z.string({ required_error: 'La contraseña es obligatoria.' }).min(1, 'La contraseña es obligatoria.'),
});

/** HU-004 / AD80 */
export const perfil = z.object({ nombre, correo });

export const cambioContrasena = z
  .object({
    actual: z.string({ required_error: 'Escribe tu contraseña actual.' }).min(1, 'Escribe tu contraseña actual.'),
    nueva: contrasena,
    confirmacion: z.string({ required_error: 'Confirma la contraseña.' }),
  })
  .refine((d) => d.nueva === d.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden.' });

/** HU-005 / A06 */
export const solicitudRecuperacion = z.object({ correo });

const token = z
  .string({ required_error: 'El enlace no es válido.' })
  .regex(/^[a-f0-9]{64}$/, 'El enlace no es válido.');

export const tokenParam = z.object({ token });

/** HU-005 / A08 */
export const restablecer = z
  .object({ token, contrasena, confirmacion: z.string({ required_error: 'Confirma la contraseña.' }) })
  .refine((d) => d.contrasena === d.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden.' });
