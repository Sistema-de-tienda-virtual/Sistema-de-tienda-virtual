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
