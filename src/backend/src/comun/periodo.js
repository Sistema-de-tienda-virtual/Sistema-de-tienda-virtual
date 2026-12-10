import { z } from 'zod';

const MAXIMO_DIAS = 732;
const fecha = (campo) =>
  z
    .string({ required_error: `La fecha ${campo} es obligatoria.` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `La fecha ${campo} debe tener el formato AAAA-MM-DD.`)
    .refine((valor) => !Number.isNaN(Date.parse(`${valor}T00:00:00Z`)), `La fecha ${campo} no es válida.`);

function dias(desde, hasta) {
  return (Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000;
}

/** Comprueba que desde ≤ hasta y que el periodo no pase de dos años. */
export function validarPeriodo(esquema, { opcional = false } = {}) {
  return esquema.superRefine((datos, ctx) => {
    const { desde, hasta } = datos;
    if (opcional && !desde && !hasta) return;
    if (!desde || !hasta) {
      ctx.addIssue({ code: 'custom', path: [desde ? 'hasta' : 'desde'], message: 'Indica las dos fechas del periodo.' });
      return;
    }
    if (dias(desde, hasta) < 0) {
      ctx.addIssue({ code: 'custom', path: ['desde'], message: 'El periodo es inválido: desde debe ser anterior o igual a hasta.' });
    } else if (dias(desde, hasta) > MAXIMO_DIAS) {
      ctx.addIssue({ code: 'custom', path: ['hasta'], message: 'El periodo máximo permitido es de dos años.' });
    }
  });
}

/** Periodo obligatorio (reportes y resumen de pagos). */
export const periodo = validarPeriodo(z.object({ desde: fecha('desde'), hasta: fecha('hasta') }));

export const fechaOpcional = (campo) => fecha(campo).optional();
