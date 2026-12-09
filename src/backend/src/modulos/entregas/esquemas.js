import { z } from 'zod';

/** GET /api/repartidor/entregas?vista=activas|historial (D02, D04). */
export const filtrosEntregas = z.object({
  vista: z.enum(['activas', 'historial'], { errorMap: () => ({ message: 'Vista no válida.' }) }).default('activas'),
});

/** PUT /api/repartidor/entregas/:id/estado (HU-036): el repartidor solo marca En camino o Entregado. */
export const cambiarEstado = z.object({
  estado: z.enum(['EN_CAMINO', 'ENTREGADO'], {
    errorMap: (_problema, ctx) => ({ message: ctx.data === undefined ? 'El estado es obligatorio.' : 'Solo puedes marcar «En camino» o «Entregado».' }),
  }),
});
