import { z } from 'zod';
import { cuerpoCambioEstado } from '../pedidos/esquemas.js';

/** GET /api/repartidor/entregas?vista=activas|historial (D02, D04). */
export const filtrosEntregas = z.object({
  vista: z.enum(['activas', 'historial'], { errorMap: () => ({ message: 'Vista no válida.' }) }).default('activas'),
});

/**
 * PUT /api/repartidor/entregas/:id/estado (HU-036): el repartidor marca En camino,
 * Entregado o No entregado; este último exige el motivo (CA-4).
 */
export const cambiarEstado = cuerpoCambioEstado(
  z.enum(['EN_CAMINO', 'ENTREGADO', 'NO_ENTREGADO'], {
    errorMap: (_problema, ctx) => ({
      message: ctx.data === undefined ? 'El estado es obligatorio.' : 'Solo puedes marcar «En camino», «Entregado» o «No entregado».',
    }),
  }),
);
