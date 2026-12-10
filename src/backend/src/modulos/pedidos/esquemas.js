import { z } from 'zod';
import { ahoraLocal, esFechaValida } from './franjas.js';
import { ESTADOS_CON_MOTIVO } from './estados.js';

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

const obligatorio = (campo, max) =>
  z
    .string({ required_error: `${campo} es obligatorio.`, invalid_type_error: `${campo} no es válido.` })
    .trim()
    .min(1, `${campo} es obligatorio.`)
    .max(max, `${campo} admite máximo ${max} caracteres.`);

const opcional = (campo, max) =>
  z
    .string({ invalid_type_error: `${campo} no es válido.` })
    .trim()
    .max(max, `${campo} admite máximo ${max} caracteres.`)
    .optional()
    .transform((v) => v || null);

const idObligatorio = (mensaje) =>
  z.coerce.number({ required_error: mensaje, invalid_type_error: mensaje }).int(mensaje).positive(mensaje);

/**
 * POST /api/pedidos: confirmar el pedido (HU-023, HU-024, HU-025, HU-026).
 * La cuenta no guarda teléfono ni dirección, así que se piden siempre. Si el pedido
 * es «para mí» (HU-023 CA-2) el destinatario es el nombre de la cuenta.
 */
export const crearPedido = z
  .object({
    paraOtraPersona: z.boolean({ invalid_type_error: 'Indica si el pedido es para otra persona.' }).default(false),
    nombreDestinatario: opcional('El nombre del destinatario', 120),
    // HU-023 CA-3; ck_pedido_telefono_destinatario (script 05) exige mínimo 7 caracteres.
    telefonoDestinatario: obligatorio('El teléfono', 20).regex(/^\+?[\d\s-]{7,20}$/, 'Escribe un teléfono válido (solo números, mínimo 7).'),
    idZona: idObligatorio('Elige la zona de entrega.'),
    direccion: obligatorio('La dirección', 200),
    barrio: obligatorio('El barrio', 100),
    ciudad: obligatorio('La ciudad', 100),
    referencia: opcional('La referencia', 255),
    fechaEntrega,
    idFranja: idObligatorio('Elige la franja de entrega.'),
    // HU-025 / RN-44: opcional, máximo 200 caracteres.
    dedicatoria: opcional('La dedicatoria', 200),
    metodoPago: z.enum(['TARJETA', 'TRANSFERENCIA', 'CONTRAENTREGA'], {
      errorMap: (_p, ctx) => ({ message: ctx.data === undefined ? 'Elige el método de pago.' : 'Método de pago no válido.' }),
    }),
  })
  .superRefine((datos, ctx) => {
    // HU-023 CA-1 y CA-3: para otra persona el nombre es obligatorio.
    if (datos.paraOtraPersona && !datos.nombreDestinatario) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['nombreDestinatario'], message: 'El nombre del destinatario es obligatorio.' });
    }
  });

/** Ciclo de estados del pedido (RN-22, ENUM de `pedido.estado`). */
export const ESTADOS_PEDIDO = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO', 'NO_ENTREGADO'];

const estadoPedido = z.enum(ESTADOS_PEDIDO, {
  // zod no deja combinar errorMap con required_error: se distingue aquí.
  errorMap: (_problema, ctx) => ({ message: ctx.data === undefined ? 'El estado es obligatorio.' : 'Estado no válido.' }),
});

/**
 * Cuerpo del cambio de estado. HU-033 CA-3 y HU-036 CA-4: cancelar o no entregar
 * exige el motivo (ck_historial_motivo).
 */
export function cuerpoCambioEstado(estado) {
  return z
    .object({
      estado,
      motivo: z.string({ invalid_type_error: 'El motivo no es válido.' }).trim().max(255, 'El motivo admite máximo 255 caracteres.').optional(),
    })
    .superRefine(({ estado: nuevo, motivo }, ctx) => {
      if (ESTADOS_CON_MOTIVO.includes(nuevo) && !motivo) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['motivo'], message: 'Escribe el motivo.' });
      }
    })
    .transform(({ estado: nuevo, motivo }) => ({ estado: nuevo, motivo: motivo || null }));
}

/** PUT /api/admin/pedidos/:id/estado (HU-033, AD13). */
export const cambiarEstado = cuerpoCambioEstado(estadoPedido);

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

/** GET /api/empleado/pedidos?estado=&busqueda= (E02). */
export const filtrosPorPreparar = z.object({
  estado: z.enum(['CONFIRMADO', 'EN_PREPARACION'], { errorMap: () => ({ message: 'Estado no válido.' }) }).optional(),
  busqueda: z.string().trim().max(100, 'La búsqueda admite máximo 100 caracteres.').optional(),
});

/**
 * PUT /api/empleado/pedidos/:id/estado (E02). El personal solo inicia la preparación:
 * la salida a reparto exige repartidor y la cancelación, motivo; esas las hace el administrador.
 */
export const iniciarPreparacion = cuerpoCambioEstado(
  z.enum(['EN_PREPARACION'], {
    errorMap: (_p, ctx) => ({ message: ctx.data === undefined ? 'El estado es obligatorio.' : 'Solo puedes iniciar la preparación.' }),
  }),
);

// ---------------------------------------------------------------------------
// AD70 Configuración de entregas: zonas de cobertura y franjas (RN-23, RN-24)
// ---------------------------------------------------------------------------

const estadoConfiguracion = z.enum(['ACTIVA', 'INACTIVA'], {
  errorMap: (_p, ctx) => ({ message: ctx.data === undefined ? 'El estado es obligatorio.' : 'Estado no válido.' }),
});

/** POST /api/admin/zonas. */
export const crearZona = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio.', invalid_type_error: 'El nombre es obligatorio.' })
    .trim()
    .min(1, 'El nombre es obligatorio.')
    .max(80, 'El nombre admite máximo 80 caracteres.'),
});

/** PUT /api/admin/zonas/:id: renombrar y activar o desactivar. */
export const editarZona = crearZona.extend({ estado: estadoConfiguracion });

/** "8:00", "08:00" o "08:00:00" → "08:00:00". */
const hora = z
  .string({ required_error: 'La hora es obligatoria.', invalid_type_error: 'La hora no es válida.' })
  .trim()
  .regex(/^([01]?\d|2[0-3]):[0-5]\d(:00)?$/, 'Usa el formato HH:MM.')
  .transform((v) => `${v.split(':').slice(0, 2).map((p) => p.padStart(2, '0')).join(':')}:00`);

const camposFranja = {
  horaInicio: hora,
  horaFin: hora,
  cupoMaximo: z.coerce
    .number({ required_error: 'El cupo es obligatorio.', invalid_type_error: 'El cupo debe ser un número.' })
    .int('El cupo debe ser un número entero.')
    .min(1, 'El cupo debe ser al menos 1.')
    .max(500, 'El cupo admite máximo 500 pedidos.'),
};
const finDespuesDeInicio = [
  (f) => f.horaFin > f.horaInicio,
  { path: ['horaFin'], message: 'La hora de fin debe ser posterior a la de inicio.' },
];

/** POST /api/admin/franjas. RN-24: cada franja tiene su cupo máximo. */
export const crearFranja = z.object(camposFranja).refine(...finDespuesDeInicio);

/** PUT /api/admin/franjas/:id. */
export const editarFranja = z.object({ ...camposFranja, estado: estadoConfiguracion }).refine(...finDespuesDeInicio);
