import { z } from 'zod';
import { fechaOpcional, periodo, validarPeriodo } from '../../comun/periodo.js';

export const resumen = periodo;

/** Historial de pagos: búsqueda por número de pago o de pedido, estado y periodo. */
export const listado = validarPeriodo(
  z.object({
    page: z.coerce.number().int().min(0, 'La página no puede ser negativa.').default(0),
    size: z.coerce.number().int().min(1, 'El tamaño mínimo es 1.').max(100, 'El tamaño máximo es 100.').default(20),
    q: z
      .string()
      .trim()
      .optional()
      .transform((valor) => valor || undefined)
      .refine((valor) => valor === undefined || /^\d+$/.test(valor.replace(/^(AR|PG)-?/i, '')), {
        message: 'Busca por el número del pago o del pedido.',
      })
      .transform((valor) => (valor === undefined ? undefined : Number(valor.replace(/^(AR|PG)-?/i, '')))),
    estado: z
      .enum(['PENDIENTE', 'APROBADO', 'RECHAZADO'], {
        errorMap: () => ({ message: 'El estado debe ser PENDIENTE, APROBADO o RECHAZADO.' }),
      })
      .optional(),
    desde: fechaOpcional('desde'),
    hasta: fechaOpcional('hasta'),
  }),
  { opcional: true },
);
