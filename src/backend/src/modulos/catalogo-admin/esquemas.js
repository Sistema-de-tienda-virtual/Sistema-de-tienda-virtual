import { z } from 'zod';
import { texto } from '../../comun/validar.js';

const entero = (campo) =>
  z.coerce
    .number({ invalid_type_error: `${campo} debe ser un número.`, required_error: `${campo} es obligatorio.` })
    .int(`${campo} debe ser un número entero.`);

const datosProducto = {
  nombre: texto('El nombre', { max: 150 }),
  descripcion: texto('La descripción', { max: 1000 }),
  // RN-09: precio mayor que cero. DECIMAL(12,2).
  precio: z.coerce
    .number({ invalid_type_error: 'El precio debe ser un número.', required_error: 'El precio es obligatorio.' })
    .positive('El precio debe ser mayor que cero.')
    .max(9999999999.99, 'El precio es demasiado alto.')
    .refine((v) => Number.isInteger(Number((v * 100).toFixed(6))), 'El precio admite máximo dos decimales.'),
  idCategoria: entero('La categoría').positive('Selecciona una categoría.'),
  ocasiones: z.array(entero('La ocasión').positive()).default([]).transform((l) => [...new Set(l)]),
  // RN-08: fecha de ingreso.
  fechaIngreso: z
    .string({ required_error: 'La fecha de ingreso es obligatoria.' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha de ingreso no es válida.')
    .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00`).getTime()), 'La fecha de ingreso no es válida.'),
  // RN-14: vida útil estimada en días.
  vidaUtilDias: entero('La vida útil').positive('La vida útil debe ser mayor que cero.').max(65535, 'La vida útil es demasiado alta.'),
};

/** AD21 Nuevo producto. HU-009 (RN-08, RN-09, RN-10, RN-14). */
export const crearProducto = z.object({
  ...datosProducto,
  // RN-10: el stock inicial no puede ser negativo. Entra como movimiento ENTRADA (RN-15).
  stockInicial: entero('El stock inicial').min(0, 'El stock inicial no puede ser negativo.').max(1000000, 'El stock inicial es demasiado alto.'),
});

/** AD22 Editar producto. HU-010. El stock no se edita aquí (RN-15). */
export const editarProducto = z.object(datosProducto);

const estadoProducto = z.enum(['ACTIVO', 'INACTIVO'], { errorMap: () => ({ message: 'Estado no válido.' }) });

/** AD25 Desactivar producto. HU-011 (RN-16). */
export const cambiarEstadoProducto = z.object({ estado: estadoProducto });

export const filtrosProducto = z.object({
  busqueda: z.string().trim().max(100).optional(),
  categoria: z.coerce.number().int().positive().optional(),
  estado: estadoProducto.optional(),
});

/** AD27 Categoría u ocasión. HU-012 (RN-17 / RN-40: nombre único). */
export const etiqueta = z.object({ nombre: texto('El nombre', { max: 60 }) });

export const cambiarEstadoEtiqueta = z.object({
  estado: z.enum(['ACTIVA', 'INACTIVA'], { errorMap: () => ({ message: 'Estado no válido.' }) }),
});
