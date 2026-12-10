/**
 * Reglas puras del checkout (HU-023, HU-024, HU-026). Sin base de datos para poder
 * probarlas en pruebas/unitarias/checkout.test.js.
 */

/**
 * Carrito de `leerParaCheckout` (módulo carrito) → ítems del pedido con el precio
 * congelado (RN-13). Se ordenan por producto porque inventario bloquea sus filas en
 * orden numérico ascendente de id de producto (contrato del carrito, paso 3).
 *
 * @param {{ items: { productoId: string, cantidad: number, precioUnitarioVigente: string }[] }} carrito
 * @returns {{ idProducto: number, cantidad: number, precioUnitario: number }[]}
 */
export function itemsDelPedido(carrito) {
  return carrito.items
    .map((item) => ({
      idProducto: Number(item.productoId),
      cantidad: item.cantidad,
      precioUnitario: Number(item.precioUnitarioVigente),
    }))
    .sort((a, b) => a.idProducto - b.idProducto);
}

/** HU-024 CA-3 y RN-G1: por qué no se puede usar la franja elegida (o null si se puede). */
export function mensajeFranja({ estado, disponible, motivo }) {
  if (estado !== 'ACTIVA') return 'La franja elegida no está disponible. Elige otra.';
  if (disponible) return null;
  return motivo === 'SIN_CUPO'
    ? 'La franja elegida ya no tiene cupo para esa fecha. Elige otra.'
    : 'La franja elegida ya empezó. Elige una franja posterior u otra fecha.';
}
