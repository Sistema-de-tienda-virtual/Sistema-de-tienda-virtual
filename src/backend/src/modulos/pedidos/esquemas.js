import { z } from 'zod';
import { ahoraLocal, esFechaValida } from './franjas.js';

/**
 * Fecha de entrega AAAA-MM-DD. RN-G1 / HU-024 CA-2: no puede ser anterior a hoy.
 * Se deja aparte porque el checkout (HU-026) la vuelve a validar al confirmar.
 */
export const fechaEntrega = z
  .string({ required_error: 'La fecha de entrega es obligatoria.', invalid_type_error: 'La fecha de entrega no es válida.' })
  .trim()
  .superRefine((valor, ctx) => {
    if (!valor) return ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'La fecha de entrega es obligatoria.' });
    if (!esFechaValida(valor)) return ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'La fecha de entrega no es válida.' });
    if (valor < ahoraLocal().fecha) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'La fecha de entrega no puede ser anterior a hoy.' });
    }
  });

/** GET /api/franjas?fecha=AAAA-MM-DD (HU-024). */
export const consultaFranjas = z.object({ fecha: fechaEntrega });

/** Ciclo de estados del pedido (RN-22, ENUM de `pedido.estado`). */
export const ESTADOS_PEDIDO = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'];

const estadoPedido = z.enum(ESTADOS_PEDIDO, {
  // zod no deja combinar errorMap con required_error: se distingue aquí.
  errorMap: (_problema, ctx) => ({ message: ctx.data === undefined ? 'El estado es obligatorio.' : 'Estado no válido.' }),
});

/** PUT /api/admin/pedidos/:id/estado (HU-033, AD13). */
export const cambiarEstado = z.object({ estado: estadoPedido });

/** PUT /api/admin/pedidos/:id/repartidor (HU-034, AD14). */
export const asignarRepartidor = z.object({
  idRepartidor: z.coerce
    .number({ required_error: 'Selecciona un repartidor.', invalid_type_error: 'Selecciona un repartidor.' })
    .int('Selecciona un repartidor.')
    .positive('Selecciona un repartidor.'),
});

/** GET /api/admin/pedidos?estado=&fecha=&busqueda= (HU-032 CA-2 y CA-3). */
export const filtrosPedidos = z.object({
  estado: estadoPedido.optional(),
  // Fecha de entrega a filtrar; aquí sí se permiten fechas pasadas.
  fecha: z.string().trim().refine(esFechaValida, 'La fecha no es válida.').optional(),
  busqueda: z.string().trim().max(100, 'La búsqueda admite máximo 100 caracteres.').optional(),
});
