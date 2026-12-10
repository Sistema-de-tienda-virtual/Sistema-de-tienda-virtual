import { config } from '../config/env.js';

/**
 * Envío de correos. En el MVP no hay servidor de correo configurado: el
 * mensaje se escribe en la consola del backend para poder seguir el enlace.
 * Para enviar correos reales basta con reemplazar el cuerpo de esta función
 * (por ejemplo con nodemailer) sin tocar los módulos que la usan.
 */
export async function enviarCorreo({ para, asunto, texto }) {
  if (config.entorno === 'test') return;
  // El cuerpo puede llevar un enlace de recuperación: en producción no se escribe en los registros.
  if (config.esProduccion) {
    console.log(`[correo] Para: ${para} · Asunto: ${asunto} (sin servidor de correo configurado)`);
    return;
  }
  console.log(`\n[correo] Para: ${para}\n[correo] Asunto: ${asunto}\n${texto}\n`);
}
