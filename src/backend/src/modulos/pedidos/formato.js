/**
 * Utilidades de presentación de pedidos sin base de datos, para poder probarlas
 * en pruebas/unitarias/pedidos.test.js.
 */

/** Código visible del pedido (AD11, AD12): 1052 → "AR-1052", 7 → "AR-0007". */
export const codigoPedido = (id) => `AR-${String(id).padStart(4, '0')}`;

/**
 * HU-032: la búsqueda del panel acepta el código ("AR-1052", "ar1052", "#1052",
 * "1052") o parte del nombre del cliente o del destinatario.
 *
 * @returns {{ id: number | null, patron: string }}
 */
export function interpretarBusqueda(texto) {
  const limpio = texto.trim();
  const codigo = /^#?(?:AR-?)?(\d{1,18})$/i.exec(limpio);
  return { id: codigo ? Number(codigo[1]) : null, patron: `%${limpio}%` };
}
