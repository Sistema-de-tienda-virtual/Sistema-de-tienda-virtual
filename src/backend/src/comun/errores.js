/**
 * Formato común de errores de la API (plan Fase 6, regla 3.4.5).
 *
 * Toda respuesta de error tiene esta forma:
 *
 *   {
 *     "error": {
 *       "codigo": "VALIDACION",
 *       "mensaje": "Revisa los datos del formulario.",
 *       "detalles": [{ "campo": "correo", "mensaje": "El correo no es válido." }]
 *     }
 *   }
 *
 * `detalles` solo aparece en errores de validación. El frontend lo usa para
 * marcar cada campo del formulario.
 */
export class ErrorApi extends Error {
  constructor(estado, codigo, mensaje, detalles) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }

  aJson() {
    const cuerpo = { codigo: this.codigo, mensaje: this.message };
    if (this.detalles?.length) cuerpo.detalles = this.detalles;
    return { error: cuerpo };
  }
}

export const errores = {
  validacion: (detalles, mensaje = 'Revisa los datos enviados.') =>
    new ErrorApi(400, 'VALIDACION', mensaje, detalles),
  solicitudInvalida: (mensaje) => new ErrorApi(400, 'SOLICITUD_INVALIDA', mensaje),
  noAutenticado: (mensaje = 'Debes iniciar sesión para continuar.') =>
    new ErrorApi(401, 'NO_AUTENTICADO', mensaje),
  sesionExpirada: () =>
    new ErrorApi(401, 'SESION_EXPIRADA', 'Tu sesión expiró. Inicia sesión de nuevo.'),
  credencialesInvalidas: () =>
    // RN-05 / RN-30: el mensaje no revela si el correo existe.
    new ErrorApi(401, 'CREDENCIALES_INVALIDAS', 'El correo o la contraseña no son correctos.'),
  sinPermiso: (mensaje = 'No tienes permiso para realizar esta acción.') =>
    new ErrorApi(403, 'SIN_PERMISO', mensaje),
  noEncontrado: (mensaje = 'El recurso solicitado no existe.') =>
    new ErrorApi(404, 'NO_ENCONTRADO', mensaje),
  conflicto: (mensaje, detalles) => new ErrorApi(409, 'CONFLICTO', mensaje, detalles),
  cuentaBloqueada: (minutos) =>
    new ErrorApi(
      423,
      'CUENTA_BLOQUEADA',
      `Tu cuenta está bloqueada temporalmente por intentos fallidos. Intenta de nuevo en ${minutos} minuto${minutos === 1 ? '' : 's'}.`,
    ),
  reglaNegocio: (mensaje, codigo = 'REGLA_NEGOCIO') => new ErrorApi(422, codigo, mensaje),
  noImplementado: (mensaje = 'Esta funcionalidad todavía no está implementada.') =>
    new ErrorApi(501, 'NO_IMPLEMENTADO', mensaje),
};
