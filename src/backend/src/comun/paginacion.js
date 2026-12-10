/**
 * Utilidades compartidas por inventario, pagos y reportes.
 *
 * Las pantallas de estos módulos esperan páginas que empiezan en 0 con la forma
 * { items, pagina, tamano, totalElementos, totalPaginas }.
 */

/** Arma la respuesta paginada. */
export function pagina(items, { page, size }, total) {
  return {
    items,
    pagina: page,
    tamano: size,
    totalElementos: total,
    totalPaginas: Math.ceil(total / size),
  };
}

/** LIMIT y OFFSET como texto: mysql2 con execute no acepta números en LIMIT. */
export function limites({ page, size }) {
  return [String(size), String(page * size)];
}

/** '2026-12-09 14:30:00' (dateStrings del pool) → '2026-12-09T14:30:00'. */
export function fechaHora(valor) {
  return valor ? String(valor).replace(' ', 'T') : null;
}
