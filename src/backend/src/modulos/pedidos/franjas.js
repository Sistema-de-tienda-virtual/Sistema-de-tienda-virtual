/**
 * Reglas de disponibilidad de las franjas de entrega (HU-024). No tocan la base
 * de datos para poder probarlas sin Docker (pruebas/unitarias/pedidos.test.js).
 */

const dos = (n) => String(n).padStart(2, '0');

/** Fecha (AAAA-MM-DD) y hora (HH:MM:SS) locales del servidor. */
export function ahoraLocal(momento = new Date()) {
  return {
    fecha: `${momento.getFullYear()}-${dos(momento.getMonth() + 1)}-${dos(momento.getDate())}`,
    hora: `${dos(momento.getHours())}:${dos(momento.getMinutes())}:${dos(momento.getSeconds())}`,
  };
}

/** true si el texto es una fecha AAAA-MM-DD que existe en el calendario (rechaza 2026-02-30). */
export function esFechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const momento = new Date(`${texto}T00:00:00`);
  return !Number.isNaN(momento.getTime()) && ahoraLocal(momento).fecha === texto;
}

/**
 * Decide si una franja se puede elegir para una fecha.
 *
 * - RN-G1: si la fecha es hoy, una franja que ya empezó no se ofrece (HORA_PASADA).
 * - RN-24 / HU-024 CA-3: una franja que alcanzó su cupo se muestra como "Sin cupo" (SIN_CUPO).
 *
 * @param {{ horaInicio: string, cupoMaximo: number, ocupados: number }} franja horas en HH:MM:SS
 * @param {string} fecha AAAA-MM-DD
 * @param {{ fecha: string, hora: string }} ahora resultado de ahoraLocal()
 */
export function disponibilidadFranja({ horaInicio, cupoMaximo, ocupados }, fecha, ahora) {
  const disponibles = Math.max(cupoMaximo - ocupados, 0);
  let motivo = null;
  if (fecha === ahora.fecha && horaInicio <= ahora.hora) motivo = 'HORA_PASADA';
  else if (disponibles === 0) motivo = 'SIN_CUPO';
  return { disponibles, disponible: motivo === null, motivo };
}
