import { z } from 'zod';

const maximoProducto = 18446744073709551615n;
const referente = z
  .string()
  .refine(
    (id) => /^[1-9][0-9]{0,4}$/.test(id) && BigInt(id) <= 65535n,
    'Usa un identificador entre 1 y 65535.',
  );

const importe = z
  .string()
  .regex(
    /^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/,
    'Usa un importe COP no negativo con hasta 10 enteros y 2 decimales.',
  )
  .transform((valor) => {
    const [entero, decimal = ''] = valor.split('.');
    return `${entero}.${decimal.padEnd(2, '0')}`;
  });

function centavos(valor) {
  const [entero, decimal] = valor.split('.');
  return BigInt(entero) * 100n + BigInt(decimal);
}

export const consulta = z
  .object({
    busqueda: z
      .string()
      .trim()
      .refine(
        (texto) => [...texto].length <= 150,
        'La búsqueda admite hasta 150 caracteres.',
      )
      .optional(),
    categoria: referente.optional(),
    ocasion: referente.optional(),
    precioMin: importe.optional(),
    precioMax: importe.optional(),
    pagina: z
      .string()
      .regex(/^[1-9][0-9]{0,9}$/)
      .refine((valor) => Number(valor) <= 2147483647, 'Pagina fuera de rango.')
      .default('1')
      .transform(Number),
  })
  .strict()
  .superRefine(({ precioMin, precioMax }, contexto) => {
    if (
      precioMin !== undefined &&
      precioMax !== undefined &&
      centavos(precioMin) > centavos(precioMax)
    ) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['precioMax'],
        message: 'El precio mínimo no puede superar al precio máximo.',
      });
    }
  });

export const producto = z.object({
  id: z
    .string()
    .refine(
      (id) => /^[1-9][0-9]{0,19}$/.test(id) && BigInt(id) <= maximoProducto,
      'El identificador de producto no es válido.',
    ),
});

export const sinConsulta = z.object({}).strict();
