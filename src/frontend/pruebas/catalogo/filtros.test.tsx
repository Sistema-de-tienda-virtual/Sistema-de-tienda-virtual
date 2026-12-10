// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { AppCatalogo } from './app-catalogo';
import {
  leerRangoPrecio,
  normalizarImporte,
  PriceRangeFilter,
} from '../../src/modulos/catalogo/filtros';
import type { Product } from '../../src/modulos/catalogo/tipos';

const rose: Product = {
  id: '1',
  nombre: 'Rosa roja',
  precio: '8000.00',
  categoria: { id: '1', nombre: 'Rosas' },
  imagenUrl: '/imagenes/producto-sin-imagen.png',
  disponibilidad: 'DISPONIBLE',
};

const categories = [
  { id: '1', nombre: 'Rosas' },
  { id: '2', nombre: 'Ramos' },
];
const occasions = [{ id: '1', nombre: 'Cumpleaños' }];

function Location() {
  const location = useLocation();
  return (
    <output data-testid="location" hidden>
      {location.pathname}
      {location.search}
    </output>
  );
}

function open(path = '/catalogo') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppCatalogo />
      <Location />
    </MemoryRouter>,
  );
}

type Api = (url: URL) => Response | Promise<Response> | undefined;

function mockApi(handle: Api = () => undefined) {
  const send = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    const response = handle(url);
    if (response) return response;
    if (url.pathname.endsWith('/productos/1')) {
      return Response.json({
        ...rose,
        descripcion: 'Rosa individual',
        ocasiones: occasions,
      });
    }
    return Response.json({
      items: [rose],
      filtros: { categorias: categories, ocasiones: occasions },
    });
  });
  vi.stubGlobal('fetch', send);
  return send;
}

function location() {
  return screen.getByTestId('location').textContent;
}

it.each([
  ['0', '0.00'],
  ['8000.2', '8000.20'],
  ['9999999999.99', '9999999999.99'],
])('normaliza importes COP sin perder decimales: %s', (entrada, esperado) => {
  expect(normalizarImporte(entrada)).toBe(esperado);
});

it.each(['-1', '01', '1.234', '10000000000', '1,25'])(
  'rechaza importes COP inválidos: %s',
  (entrada) => {
    expect(normalizarImporte(entrada)).toBeNull();
  },
);

it('detecta límites repetidos e invertidos en la URL con precisión decimal', () => {
  expect(
    leerRangoPrecio(new URLSearchParams('precioMin=1&precioMin=2')).error,
  ).toBe('Cada límite de precio puede aparecer una sola vez.');
  expect(
    leerRangoPrecio(new URLSearchParams('precioMin=100.01&precioMax=100.00'))
      .error,
  ).toBe('El precio mínimo no puede superar al precio máximo.');
});

it('aplica un límite opcional conservando el importe exacto', () => {
  const onApply = vi.fn();
  render(
    <PriceRangeFilter
      minimum=""
      maximum=""
      disabled={false}
      customer={false}
      onApply={onApply}
    />,
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Precio mínimo COP' }), {
    target: { value: '8000.25' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(onApply).toHaveBeenCalledWith('8000.25', '');
});

it('permite ajustar un límite desde el deslizador de cliente registrado', () => {
  const onApply = vi.fn();
  render(
    <PriceRangeFilter
      minimum=""
      maximum=""
      disabled={false}
      customer
      onApply={onApply}
    />,
  );
  expect(
    screen
      .getByText('Precio mínimo aproximado')
      .classList.contains('solo-lectores'),
  ).toBe(true);
  expect(
    screen
      .getByText('Precio máximo aproximado')
      .classList.contains('solo-lectores'),
  ).toBe(true);
  fireEvent.change(
    screen.getByRole('slider', { name: 'Precio mínimo aproximado' }),
    { target: { value: '25000' } },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(onApply).toHaveBeenCalledWith('25000.00', '');
});

it('rechaza un rango invertido sin actualizar los filtros', () => {
  const onApply = vi.fn();
  render(
    <PriceRangeFilter
      minimum=""
      maximum=""
      disabled={false}
      customer={false}
      onApply={onApply}
    />,
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Precio mínimo COP' }), {
    target: { value: '100.01' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: 'Precio máximo COP' }), {
    target: { value: '100.00' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(screen.getByRole('alert').textContent).toBe(
    'El precio mínimo no puede superar al precio máximo.',
  );
  expect(onApply).not.toHaveBeenCalled();
});

function requests(send: ReturnType<typeof mockApi>) {
  return send.mock.calls
    .map(([input]) => new URL(String(input)))
    .filter((url) => url.pathname.endsWith('/productos'));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('anuncia la carga y el error antes de los filtros sin ocultar los controles', async () => {
  let respond: (value: Response) => void = () => {};
  mockApi((url) =>
    url.pathname.endsWith('/productos')
      ? new Promise<Response>((resolve) => {
          respond = resolve;
        })
      : undefined,
  );
  open();
  const filters = screen.getByRole('region', {
    name: 'Buscar y filtrar productos',
  });
  const loading = screen.getByRole('status');
  expect(loading.textContent).toBe('Cargando productos…');
  expect(
    loading.compareDocumentPosition(filters) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  await act(async () => {
    respond(new Response(null, { status: 503 }));
  });
  const error = await screen.findByRole('alert');
  expect(error.textContent).toBe('No se pudo cargar el catálogo.');
  expect(
    error.compareDocumentPosition(filters) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    screen.getByRole('searchbox', { name: 'Buscar por nombre' }),
  ).toBeTruthy();
});

it('carga las opciones de la API y expone controles con etiquetas', async () => {
  mockApi();
  open();
  const filters = screen.getByRole('region', {
    name: 'Buscar y filtrar productos',
  });
  expect(
    screen.getByRole('searchbox', { name: 'Buscar por nombre' }),
  ).toBeTruthy();
  const categoryGroup = within(filters).getByRole('group', {
    name: 'Tipo de flor',
  });
  const occasionGroup = within(filters).getByRole('group', {
    name: 'Ocasión',
  });
  const category = await within(categoryGroup).findByRole<HTMLInputElement>(
    'radio',
    { name: 'Rosas' },
  );
  const occasion = await within(occasionGroup).findByRole<HTMLInputElement>(
    'radio',
    { name: 'Cumpleaños' },
  );
  expect(category.disabled).toBe(false);
  expect(occasion.disabled).toBe(false);
  category.focus();
  expect(document.activeElement).toBe(category);
});

it('permite filtrar desde las categorías rápidas del encabezado', async () => {
  const send = mockApi();
  open();
  const quickCategories = await screen.findByRole('list', {
    name: 'Categorías rápidas',
  });
  fireEvent.click(
    await within(quickCategories).findByRole('button', { name: 'Rosas' }),
  );
  expect(location()).toBe('/catalogo?categoria=1');
  expect(requests(send).at(-1)?.search).toBe('?categoria=1');
});

it('combina criterios en la URL, conserva los filtros al borrar el término y permite limpiar todo', async () => {
  const send = mockApi();
  open('/catalogo?busqueda=rosa');
  const categoryGroup = screen.getByRole('group', { name: 'Tipo de flor' });
  const occasionGroup = screen.getByRole('group', { name: 'Ocasión' });
  const category = await within(categoryGroup).findByRole('radio', {
    name: 'Rosas',
  });
  fireEvent.click(category);
  const occasion = await within(occasionGroup).findByRole('radio', {
    name: 'Cumpleaños',
  });
  fireEvent.click(occasion);
  expect(location()).toBe('/catalogo?busqueda=rosa&categoria=1&ocasion=1');
  expect(requests(send).at(-1)?.search).toBe(
    '?busqueda=rosa&categoria=1&ocasion=1',
  );
  const active = screen.getByRole('list', { name: 'Criterios activos' });
  expect(within(active).getByText('Categoría: Rosas')).toBeTruthy();
  expect(within(active).getByText('Ocasión: Cumpleaños')).toBeTruthy();
  vi.useFakeTimers();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(location()).toBe('/catalogo?categoria=1&ocasion=1');

  fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
  await act(async () => {});
  expect(location()).toBe('/catalogo');
  expect(requests(send).at(-1)?.search).toBe('');
});

it('conserva los parámetros al ir al detalle y regresar', async () => {
  mockApi();
  const query = 'busqueda=rosa&categoria=1&ocasion=1';
  open('/catalogo?' + query);
  fireEvent.click(
    await screen.findByRole('link', {
      name: /Imagen de producto no disponible Rosas Rosa roja/,
    }),
  );
  await screen.findByRole('heading', { name: 'Rosa roja', level: 1 });
  expect(location()).toBe('/producto/1?' + query);

  fireEvent.click(screen.getByRole('link', { name: /Volver al catálogo/ }));
  expect(location()).toBe('/catalogo?' + query);
  const search = screen.getByRole<HTMLInputElement>('searchbox', {
    name: 'Buscar por nombre',
  });
  expect(search.value).toBe('rosa');
  const categoryGroup = screen.getByRole('group', { name: 'Tipo de flor' });
  expect(
    await within(categoryGroup).findByRole('radio', {
      name: 'Rosas',
      checked: true,
    }),
  ).toBeTruthy();
});

it('muestra un mensaje específico cuando los criterios no tienen coincidencias', async () => {
  mockApi((url) =>
    url.searchParams.has('busqueda')
      ? Response.json({
          items: [],
          filtros: { categorias: categories, ocasiones: occasions },
        })
      : undefined,
  );
  open('/catalogo?busqueda=sin-coincidencias');
  expect((await screen.findByRole('status')).textContent).toMatch(
    /Cargando|No se encontraron/,
  );
  expect(
    await screen.findByText('No se encontraron productos para tu búsqueda'),
  ).toBeTruthy();
});

it('recupera productos y referentes juntos al reintentar la primera carga', async () => {
  let fail = true;
  mockApi(() => {
    if (!fail) return undefined;
    fail = false;
    return new Response(null, { status: 503 });
  });
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByRole('radio', { name: 'Rosas' })).toBeTruthy();
  expect(
    await screen.findByRole('heading', { name: 'Rosa roja' }),
  ).toBeTruthy();
});

it('espera 300 ms desde la última tecla y solo consulta el término definitivo', async () => {
  vi.useFakeTimers();
  const send = mockApi();
  open();
  const field = screen.getByRole('searchbox', { name: 'Buscar por nombre' });
  fireEvent.change(field, { target: { value: 'r' } });
  await act(() => vi.advanceTimersByTimeAsync(150));
  fireEvent.change(field, { target: { value: '  rosa  ' } });
  await act(() => vi.advanceTimersByTimeAsync(299));
  expect(requests(send).map((url) => url.search)).toEqual(['']);
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(requests(send).map((url) => url.search)).toEqual([
    '',
    '?busqueda=rosa',
  ]);
  expect(location()).toBe('/catalogo?busqueda=rosa');
});

it('ignora la respuesta tardía de la consulta anterior', async () => {
  vi.useFakeTimers();
  let resolveOld: (response: Response) => void = () => {};
  mockApi((url) => {
    if (url.searchParams.get('busqueda') === 'antigua') {
      return new Promise<Response>((resolve) => {
        resolveOld = resolve;
      });
    }
    return undefined;
  });
  open();
  const field = screen.getByRole('searchbox');
  fireEvent.change(field, { target: { value: 'antigua' } });
  await act(() => vi.advanceTimersByTimeAsync(300));
  // Mientras llega la consulta nueva se conservan los productos anteriores.
  expect(screen.queryByText('Cargando productos…')).toBeNull();
  expect(
    document.querySelector('.catalogo-resultados')?.getAttribute('aria-busy'),
  ).toBe('true');
  fireEvent.change(field, { target: { value: 'nueva' } });
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(screen.getByRole('heading', { name: 'Rosa roja' })).toBeTruthy();

  await act(async () => {
    resolveOld(
      Response.json({ items: [{ ...rose, nombre: 'Respuesta anterior' }] }),
    );
  });
  expect(screen.queryByText('Respuesta anterior')).toBeNull();
  expect(location()).toBe('/catalogo?busqueda=nueva');
});

it('conserva el espacio entre palabras cuando la búsqueda se envía a mitad de la escritura', async () => {
  vi.useFakeTimers();
  mockApi(() => undefined);
  open();
  const field = screen.getByRole('searchbox') as HTMLInputElement;
  fireEvent.change(field, { target: { value: 'rosa ' } });
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(location()).toBe('/catalogo?busqueda=rosa');
  expect(field.value).toBe('rosa ');
  fireEvent.change(field, { target: { value: 'rosa roja' } });
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(field.value).toBe('rosa roja');
  expect(location()).toBe('/catalogo?busqueda=rosa+roja');
});

it('muestra el mensaje de categoría vacía y conserva el selector al quitarla', async () => {
  mockApi((url) =>
    url.searchParams.has('categoria')
      ? Response.json({
          items: [],
          filtros: { categorias: categories, ocasiones: occasions },
        })
      : undefined,
  );
  open('/catalogo?categoria=2');
  expect(
    await screen.findByText('No hay productos en esta categoría'),
  ).toBeTruthy();
  const categoryGroup = screen.getByRole('group', { name: 'Tipo de flor' });
  fireEvent.click(within(categoryGroup).getByRole('radio', { name: 'Todas' }));
  expect(
    await screen.findByRole('heading', { name: 'Rosa roja' }),
  ).toBeTruthy();
});

it('marca el campo y evita consultar un término de más de 150 caracteres', async () => {
  vi.useFakeTimers();
  const send = mockApi();
  open();
  const field = screen.getByRole('searchbox', { name: 'Buscar por nombre' });
  fireEvent.change(field, { target: { value: 'á'.repeat(151) } });
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(field.getAttribute('aria-invalid')).toBe('true');
  expect(
    document.getElementById(field.getAttribute('aria-describedby')!)
      ?.textContent,
  ).toBe('La búsqueda admite hasta 150 caracteres.');
  expect(requests(send).map((url) => url.search)).toEqual(['']);
});

it('sincroniza el filtro de categoría, conserva la ocasión y cuenta resultados reales', async () => {
  const send = mockApi((url) => {
    if (url.searchParams.get('categoria') !== '2') return undefined;
    return Response.json({
      items: [],
      filtros: { categorias: categories, ocasiones: occasions },
    });
  });
  open('/catalogo?ocasion=1');
  expect(await screen.findByText('Mostrando 1 producto')).toBeTruthy();
  const categoryGroup = screen.getByRole('group', { name: 'Tipo de flor' });
  fireEvent.click(
    await within(categoryGroup).findByRole('radio', { name: 'Ramos' }),
  );
  expect(await screen.findByText('Mostrando 0 productos')).toBeTruthy();
  expect(location()).toBe('/catalogo?ocasion=1&categoria=2');
  expect(
    within(categoryGroup).getByRole('radio', {
      name: 'Ramos',
      checked: true,
    }),
  ).toBeTruthy();
  fireEvent.click(within(categoryGroup).getByRole('radio', { name: 'Todas' }));
  expect(await screen.findByText('Mostrando 1 producto')).toBeTruthy();
  expect(requests(send).at(-1)?.search).toBe('?ocasion=1');
});

it('abre y cierra los filtros compactos sin perder los criterios de la URL', async () => {
  mockApi();
  open('/catalogo?categoria=1');

  const summary = screen.getByText('Elegir filtros');
  const disclosure = summary.closest('details')!;
  expect(disclosure.open).toBe(false);
  expect(disclosure.querySelectorAll('select')).toHaveLength(2);

  fireEvent.click(summary);
  expect(disclosure.open).toBe(true);
  const occasion = within(disclosure).getByLabelText('Ocasi\u00f3n');
  await within(disclosure).findByRole('option', { name: /cumplea/i });
  fireEvent.change(occasion, { target: { value: '1' } });
  expect(location()).toBe('/catalogo?categoria=1&ocasion=1');

  fireEvent.click(summary);
  expect(disclosure.open).toBe(false);
  expect(location()).toBe('/catalogo?categoria=1&ocasion=1');
});

it('navega un catálogo de 29 productos y conserva los filtros al cambiar de página', async () => {
  const fixture = Array.from({ length: 29 }, (_, i) => ({
    ...rose,
    id: String(i + 1),
    nombre: 'Rosa ' + (i + 1),
  }));
  const send = mockApi((url) => {
    const pagina = Number(url.searchParams.get('pagina') ?? '1');
    return Response.json({
      items: fixture.slice((pagina - 1) * 12, pagina * 12),
      filtros: { categorias: categories, ocasiones: occasions },
      paginacion: {
        pagina,
        cantidadPorPagina: 12,
        totalProductos: 29,
        totalPaginas: 3,
      },
    });
  });
  open(
    '/catalogo?busqueda=rosa&categoria=1&ocasion=1&precioMin=8000&precioMax=9000',
  );
  expect(
    await screen.findByText('Mostrando 1–12 de 29 productos'),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Página siguiente' }));
  expect(
    await screen.findByText('Mostrando 13–24 de 29 productos'),
  ).toBeTruthy();
  expect(location()).toBe(
    '/catalogo?busqueda=rosa&categoria=1&ocasion=1&precioMin=8000&precioMax=9000&pagina=2',
  );
  fireEvent.click(screen.getByRole('link', { name: 'Página 3' }));
  expect(
    await screen.findByText('Mostrando 25–29 de 29 productos'),
  ).toBeTruthy();
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Página siguiente' })
      .disabled,
  ).toBe(true);
  fireEvent.click(
    within(screen.getByRole('list', { name: 'Categorías rápidas' })).getByRole(
      'button',
      { name: 'Ramos' },
    ),
  );
  expect(
    await screen.findByText('Mostrando 1–12 de 29 productos'),
  ).toBeTruthy();
  expect(requests(send).at(-1)?.searchParams.has('pagina')).toBe(false);
  expect(requests(send).at(-1)?.searchParams.get('precioMin')).toBe('8000');
});

it('desde una página inexistente ofrece volver a una página disponible', async () => {
  mockApi((url) => {
    const pagina = Number(url.searchParams.get('pagina') ?? '1');
    return Response.json({
      items: pagina === 1 ? [rose] : [],
      filtros: { categorias: categories, ocasiones: occasions },
      paginacion: {
        pagina,
        cantidadPorPagina: 12,
        totalProductos: 1,
        totalPaginas: 1,
      },
    });
  });
  open('/catalogo?pagina=99');
  expect(await screen.findByText(/Esta página no existe/)).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Página anterior' }));
  expect(await screen.findByText('Mostrando 1–1 de 1 producto')).toBeTruthy();
  expect(location()).toBe('/catalogo');
});
