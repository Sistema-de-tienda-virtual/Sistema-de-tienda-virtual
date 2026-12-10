import { z } from 'zod';
import { fechaOpcional, validarPeriodo } from '../../comun/periodo.js';

export { periodo } from '../../comun/periodo.js';

/** HU-042: ranking con un límite de 1 a 100 productos. */
export const masVendidos = validarPeriodo(
  z.object({
    desde: fechaOpcional('desde'),
    hasta: fechaOpcional('hasta'),
    limite: z.coerce
      .number({ invalid_type_error: 'El límite debe ser numérico.' })
      .int('El límite debe ser un número entero.')
      .min(1, 'El límite debe estar entre 1 y 100.')
      .max(100, 'El límite debe estar entre 1 y 100.')
      .default(10),
  }),
);
