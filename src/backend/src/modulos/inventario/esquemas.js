import { z } from 'zod';

const pagina = z.coerce
  .number({ invalid_type_error: 'La página debe ser numérica.' })
  .int('La página debe ser un número entero.')
  .min(0, 'La página no puede ser negativa.')
  .default(0);

const tamano = z.coerce
  .number({ invalid_type_error: 'El tamaño debe ser numérico.' })
  .int('El tamaño debe ser un número entero.')
  .min(1, 'El tamaño mínimo es 1.')
  .max(100, 'El tamaño máximo es 100.')
  .default(20);

const cantidad = z.coerce
  .number({ required_error: 'La cantidad es obligatoria.', invalid_type_error: 'La cantidad debe ser numérica.' })
  .int('La cantidad debe ser un número entero.')
  .positive('La cantidad debe ser mayor que cero.')
  .max(100000, 'La cantidad máxima por movimiento es 100.000.');

/** HU-037: listado de existencias con búsqueda y filtro por nivel de stock. */
export const listado = z.object({
  page: pagina,
  size: tamano,
  q: z
    .string()
    .trim()
    .max(150, 'La búsqueda no puede superar 150 caracteres.')
    .optional()
    .transform((valor) => valor || undefined),
  stock: z
    .enum(['ALL', 'AVAILABLE', 'LOW', 'EMPTY'], { errorMap: () => ({ message: 'El filtro de inventario no es válido.' }) })
    .default('ALL'),
});

/** Historial de movimientos de un producto. */
export const movimientos = z.object({
  page: pagina,
  size: tamano,
  tipo: z
    .enum(['ENTRADA', 'VENTA', 'MERMA'], { errorMap: () => ({ message: 'El tipo de movimiento no es válido.' }) })
    .optional(),
});

/** HU-037: entrada de stock. El motivo es opcional. */
export const entrada = z.object({
  cantidad,
  motivo: z
    .string({ invalid_type_error: 'El motivo debe ser texto.' })
    .trim()
    .max(255, 'El motivo no puede superar 255 caracteres.')
    .optional()
    .transform((valor) => valor || null),
});

/** HU-040: merma. El motivo es obligatorio. */
export const merma = z.object({
  cantidad,
  motivo: z
    .string({ required_error: 'El motivo de la merma es obligatorio.', invalid_type_error: 'El motivo debe ser texto.' })
    .trim()
    .min(1, 'El motivo de la merma es obligatorio.')
    .max(255, 'El motivo no puede superar 255 caracteres.'),
});
