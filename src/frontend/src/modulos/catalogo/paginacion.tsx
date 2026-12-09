import { Link } from 'react-router-dom';
import type { CatalogPagination } from './tipos';

export function CatalogPaginationControls({
  paginacion,
  query,
}: {
  paginacion: CatalogPagination;
  query: string;
}) {
  const { pagina, totalPaginas } = paginacion;
  if (totalPaginas === 0 || (totalPaginas === 1 && pagina === 1)) return null;

  function href(number: number) {
    const params = new URLSearchParams(query);
    if (number === 1) params.delete('pagina');
    else params.set('pagina', String(number));
    return { pathname: '/catalogo', search: params.toString() };
  }

  function direction(
    number: number,
    enabled: boolean,
    name: string,
    symbol: string,
  ) {
    return enabled ? (
      <Link aria-label={name} to={href(number)}>
        {symbol}
      </Link>
    ) : (
      <button type="button" aria-label={name} disabled>
        {symbol}
      </button>
    );
  }

  const current = Math.min(pagina, totalPaginas);
  const numbers = [
    ...new Set([1, current - 1, current, current + 1, totalPaginas]),
  ]
    .filter((number) => number >= 1 && number <= totalPaginas)
    .sort((left, right) => left - right);

  return (
    <nav className="catalogo-paginacion" aria-label="Paginación del catálogo">
      {direction(
        Math.min(pagina - 1, totalPaginas),
        pagina > 1,
        'Página anterior',
        '‹',
      )}
      {numbers.map((number, index) => (
        <span className="catalogo-paginacion__grupo" key={number}>
          {index > 0 && number - numbers[index - 1] > 1 && (
            <span aria-hidden="true">…</span>
          )}
          {number === pagina ? (
            <span aria-current="page" aria-label={'Página ' + number}>
              {number}
            </span>
          ) : (
            <Link to={href(number)} aria-label={'Página ' + number}>
              {number}
            </Link>
          )}
        </span>
      ))}
      {direction(pagina + 1, pagina < totalPaginas, 'Página siguiente', '›')}
    </nav>
  );
}

export function catalogResultCount(
  paginacion: CatalogPagination | undefined,
  visibles: number,
) {
  if (!paginacion)
    return (
      'Mostrando ' + visibles + (visibles === 1 ? ' producto' : ' productos')
    );
  const { pagina, cantidadPorPagina, totalProductos } = paginacion;
  if (!visibles) return 'Mostrando 0 de ' + totalProductos + ' productos';
  const primero = (pagina - 1) * cantidadPorPagina + 1;
  return (
    'Mostrando ' +
    primero +
    '–' +
    (primero + visibles - 1) +
    ' de ' +
    totalProductos +
    (totalProductos === 1 ? ' producto' : ' productos')
  );
}
