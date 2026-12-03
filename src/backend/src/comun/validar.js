import { z } from 'zod';
import { errores } from './errores.js';

/**
 * Middleware de validación con zod. Valida body, query y params, y reemplaza
 * los valores por los ya limpios (trim, coerción de números, etc.).
 *
 *   router.post('/ruta', validar({ body: esquema }), controlador)
 *
 * Si algo no cumple, responde 400 con el formato común y un detalle por campo.
 */
export function validar(esquemas) {
  return (req, _res, next) => {
    const detalles = [];
    for (const parte of ['params', 'query', 'body']) {
      const esquema = esquemas[parte];
      if (!esquema) continue;
      const resultado = esquema.safeParse(req[parte] ?? {});
      if (resultado.success) {
        // En Express 5 req.query es de solo lectura: se guarda aparte.
        if (parte === 'query') req.consulta = resultado.data;
        else req[parte] = resultado.data;
      } else {
        for (const problema of resultado.error.issues) {
          detalles.push({
            campo: problema.path.join('.') || parte,
            mensaje: problema.message,
          });
        }
      }
    }
    if (detalles.length) return next(errores.validacion(detalles));
    next();
  };
}

// ---------------------------------------------------------------------------
// Piezas reutilizables para los esquemas de todos los módulos
// ---------------------------------------------------------------------------

export const texto = (campo, { min = 1, max }) =>
  z
    .string({ required_error: `${campo} es obligatorio.`, invalid_type_error: `${campo} debe ser texto.` })
    .trim()
    .min(min, min === 1 ? `${campo} es obligatorio.` : `${campo} debe tener al menos ${min} caracteres.`)
    .max(max, `${campo} admite máximo ${max} caracteres.`);

export const correo = z
  .string({ required_error: 'El correo es obligatorio.' })
  .trim()
  .toLowerCase()
  .min(1, 'El correo es obligatorio.')
  .max(180, 'El correo admite máximo 180 caracteres.')
  .email('El correo no tiene un formato válido.');

/** RN-02: mínimo 8 caracteres, al menos una letra y un número. */
export const contrasena = z
  .string({ required_error: 'La contraseña es obligatoria.' })
  .min(8, 'La contraseña debe tener mínimo 8 caracteres.')
  .max(72, 'La contraseña admite máximo 72 caracteres.')
  .regex(/[A-Za-zÁÉÍÓÚáéíóúÑñ]/, 'La contraseña debe incluir al menos una letra.')
  .regex(/\d/, 'La contraseña debe incluir al menos un número.');

export const idParam = z.object({
  id: z.coerce.number({ invalid_type_error: 'El id debe ser numérico.' }).int().positive('El id no es válido.'),
});
