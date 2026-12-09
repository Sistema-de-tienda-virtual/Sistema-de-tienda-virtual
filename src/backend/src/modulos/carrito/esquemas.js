import { z } from 'zod';

const maximoId = 18446744073709551615n;
export const id = z
  .string()
  .refine(
    (valor) => /^[1-9][0-9]{0,19}$/.test(valor) && BigInt(valor) <= maximoId,
    'Usa un identificador entero positivo válido.',
  );
const cantidad = z.number().int().max(2147483647);

export const agregar = z
  .object({ productoId: id, cantidad: cantidad.min(1) })
  .strict();
export const cambiar = z.object({ cantidad: cantidad.min(0) }).strict();
export const linea = z.object({ id }).strict();
export const vacio = z.object({}).strict();
