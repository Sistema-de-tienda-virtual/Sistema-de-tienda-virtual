// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { AppCatalogo } from './app-catalogo';
import type { Product } from '../../src/modulos/catalogo/tipos';

const imageUrl = '/imagenes/producto-sin-imagen.png';
const rose: Product = {
  id: '1',
  nombre: 'Rosa roja',
  precio: '8000.25',
  categoria: { id: '1', nombre: 'Rosas' },
  imagenUrl: imageUrl,
  disponibilidad: 'DISPONIBLE',
};

function Location() {
  const current = useLocation();
  return (
    <output data-testid="location" hidden>
      {current.pathname}
      {current.search}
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

function stub(send: typeof fetch) {
  vi.stubGlobal('fetch', async (url: URL, init?: RequestInit) => {
    const response = await send(url, init);
    if (!response.ok || !url.pathname.endsWith('/productos')) return response;
    return Response.json({
      ...(await response.clone().json()),
      filtros: { categorias: [], ocasiones: [] },
    });
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('muestra carga y luego renderiza productos de la API en COP con imagen provisional', async () => {
  stub(
    vi.fn().mockResolvedValue(
      Response.json({
        items: [
          rose,
          { ...rose, id: '2', nombre: 'Orquídea', disponibilidad: 'AGOTADO' },
          {
            ...rose,
            id: '3',
            nombre: 'Ramo',
            disponibilidad: 'INVENTARIO_NO_DISPONIBLE',
          },
        ],
      }),
    ),
  );
  open();
  expect(screen.getByRole('status').textContent).toBe('Cargando productos…');
  const list = await screen.findByRole('list', { name: 'Productos' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  expect(within(list).getAllByText(/\$\s*8\.000,25/)).toHaveLength(3);
  expect(within(list).getByText('Agotado')).toBeTruthy();
  expect(within(list).getByText('No disponible')).toBeTruthy();
  const images = within(list).getAllByRole('img', {
    name: 'Imagen de producto no disponible',
  });
  expect(images.every((image) => image.getAttribute('src') === imageUrl)).toBe(
    true,
  );
});

it('muestra el catálogo vacío', async () => {
  stub(vi.fn().mockResolvedValue(Response.json({ items: [] })));
  open();
  expect(
    await screen.findByText('Por el momento no hay productos disponibles.'),
  ).toBeTruthy();
});

it('mantiene el enlace al detalle con sus filtros sin ofrecer acciones de compra', async () => {
  stub(vi.fn().mockResolvedValue(Response.json({ items: [rose] })));
  open('/catalogo?categoria=1&ocasion=2');
  const nombre = await screen.findByRole('heading', { name: 'Rosa roja' });
  expect(nombre.closest('a')?.getAttribute('href')).toBe('/producto/1?categoria=1&ocasion=2');
  expect(screen.queryByRole('link', { name: /agregar|carrito/i })).toBeNull();
});

it('recupera el listado tras un error de conexión', async () => {
  stub(
    vi
      .fn()
      .mockRejectedValueOnce(new Error('Red'))
      .mockResolvedValueOnce(Response.json({ items: [rose] })),
  );
  open();
  expect((await screen.findByRole('alert')).textContent).toBe(
    'No se pudo cargar el catálogo.',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(
    await screen.findByRole('heading', { name: 'Rosa roja' }),
  ).toBeTruthy();
});

it('navega al detalle, muestra las ocasiones y permite regresar', async () => {
  const send = vi.fn<typeof fetch>((url) =>
    Promise.resolve(
      Response.json(
        String(url).endsWith('/1')
          ? {
              ...rose,
              descripcion: 'Rosa individual',
              ocasiones: [{ id: '1', nombre: 'Aniversario' }],
            }
          : { items: [rose] },
      ),
    ),
  );
  stub(send);
  open();
  fireEvent.click(
    await screen.findByRole('link', {
      name: /Imagen de producto no disponible Rosas Rosa roja/,
    }),
  );
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Rosa roja' }),
  ).toBeTruthy();
  expect(screen.getByText('Rosa individual')).toBeTruthy();
  expect(screen.getByText('Aniversario')).toBeTruthy();
  expect(screen.getByText('Disponible')).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: /Volver al catálogo/ }));
  expect(await screen.findByRole('list', { name: 'Productos' })).toBeTruthy();
});

it('muestra producto no encontrado ante 404', async () => {
  stub(vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
  open('/producto/999');
  expect(
    await screen.findByRole('heading', { name: 'Producto no encontrado' }),
  ).toBeTruthy();
});

it('sincroniza el rango con URL y API, lo combina y permite limpiarlo', async () => {
  const send = vi.fn<typeof fetch>((input) => {
    const url = new URL(String(input));
    return Promise.resolve(
      Response.json({
        items: url.searchParams.has('precioMin') ? [] : [rose],
      }),
    );
  });
  stub(send);
  open('/catalogo?categoria=1&ocasion=1');

  expect(await screen.findByRole('heading', { name: 'Rosa roja' })).toBeTruthy();
  const priceForm = document.querySelector<HTMLFormElement>(
    'form.catalogo-precio-rango',
  )!;
  fireEvent.change(
    within(priceForm).getByRole('textbox', { name: 'Precio mínimo COP' }),
    { target: { value: '8000.25' } },
  );
  fireEvent.change(
    within(priceForm).getByRole('textbox', { name: 'Precio máximo COP' }),
    { target: { value: '12000.00' } },
  );
  fireEvent.click(
    within(priceForm).getByRole('button', { name: 'Aplicar filtros' }),
  );

  expect(
    await screen.findByText('No hay productos en ese rango de precio'),
  ).toBeTruthy();
  expect(screen.getByTestId('location').textContent).toBe(
    '/catalogo?categoria=1&ocasion=1&precioMin=8000.25&precioMax=12000.00',
  );
  const catalogRequests = send.mock.calls
    .map(([input]) => new URL(String(input)))
    .filter((url) => url.pathname.endsWith('/productos'));
  expect(catalogRequests.at(-1)?.search).toBe(
    '?categoria=1&ocasion=1&precioMin=8000.25&precioMax=12000.00',
  );

  const currentPriceForm = document.querySelector<HTMLFormElement>(
    'form.catalogo-precio-rango',
  )!;
  fireEvent.click(
    within(currentPriceForm).getByRole('button', { name: 'Limpiar precio' }),
  );
  expect(await screen.findByRole('heading', { name: 'Rosa roja' })).toBeTruthy();
  expect(screen.getByTestId('location').textContent).toBe(
    '/catalogo?categoria=1&ocasion=1',
  );
});

it.each([
  ['AGOTADO', 'Agotado'],
  ['INVENTARIO_NO_DISPONIBLE', 'No disponible'],
])(
  'anuncia disponibilidad sin acción de carrito para %s',
  async (disponibilidad, label) => {
    stub(
      vi.fn().mockResolvedValue(
        Response.json({
          ...rose,
          disponibilidad,
          descripcion: 'Rosa individual',
          ocasiones: [],
        }),
      ),
    );
    open('/producto/1');
    expect(await screen.findByText(label)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /agregar/i })).toBeNull();
  },
);
