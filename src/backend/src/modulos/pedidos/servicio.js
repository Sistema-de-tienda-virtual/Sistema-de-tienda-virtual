import { consultar } from '../../config/db.js';
import { ahoraLocal, disponibilidadFranja } from './franjas.js';

// ---------------------------------------------------------------------------
// Zonas y franjas de entrega: HU-023 y HU-024
// ---------------------------------------------------------------------------

/** HU-023 (RN-23): zonas con cobertura que el cliente puede elegir en el checkout. */
export async function listarZonas() {
  return consultar("SELECT id_zona AS id, nombre FROM zona WHERE estado = 'ACTIVA' ORDER BY nombre");
}

/**
 * HU-024: franjas activas con su cupo para una fecha (RN-24, RN-G1).
 * El cupo se cuenta por (franja, fecha) con el índice ix_pedido_franja_fecha;
 * los pedidos cancelados no ocupan cupo.
 */
export async function listarFranjas(fecha) {
  const filas = await consultar(
    `SELECT f.id_franja_horaria AS id, f.hora_inicio AS horaInicio, f.hora_fin AS horaFin,
            f.cupo_maximo AS cupoMaximo, COUNT(p.id_pedido) AS ocupados
       FROM franja_horaria f
       LEFT JOIN pedido p ON p.id_franja_horaria = f.id_franja_horaria
                         AND p.fecha_entrega = ? AND p.estado <> 'CANCELADO'
      WHERE f.estado = 'ACTIVA'
      GROUP BY f.id_franja_horaria, f.hora_inicio, f.hora_fin, f.cupo_maximo
      ORDER BY f.hora_inicio`,
    [fecha],
  );
  const ahora = ahoraLocal();
  return filas.map((fila) => {
    const franja = { ...fila, ocupados: Number(fila.ocupados) };
    return { ...franja, ...disponibilidadFranja(franja, fecha, ahora) };
  });
}
