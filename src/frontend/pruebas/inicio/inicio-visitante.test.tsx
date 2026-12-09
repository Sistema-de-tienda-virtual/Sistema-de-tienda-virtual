// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { InicioVisitante } from '../../src/modulos/inicio/vista-inicio-visitante';

function Location() {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{pathname}{search}</output>;
}

function open() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <InicioVisitante />
      <Location />
    </MemoryRouter>,
  );
}

function productResponse() {
  return Response.json({
    items: [
      {
        id: '3',
        nombre: 'Ramo de rosas',
        precio: '85000.00',
        categoria: { id: '2', nombre: 'Rosas' },
        imagenUrl: '/imagenes/producto-sin-imagen.png',
        disponibilidad: 'DISPONIBLE',
      },
    ],
    filtros: {
      categorias: [{ id: '2', nombre: 'Rosas' }],
      ocasiones: [],
    },
    paginacion: {
      pagina: 1,
      cantidadPorPagina: 12,
      totalProductos: 1,
      totalPaginas: 1,
    },
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('presenta categorías y productos reales con enlaces de navegación', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(productResponse()));
  open();

  expect(
    await screen.findByRole('heading', { name: 'Compra por categoría' }),
  ).toBeTruthy();
  const categories = screen.getByRole('list', {
    name: 'Categorías de productos',
  });
  const category = within(categories).getByRole('link', { name: /Rosas/ });
  expect(category.getAttribute('href')).toBe('/catalogo?categoria=2');
  fireEvent.click(category);
  expect(screen.getByTestId('location').textContent).toBe(
    '/catalogo?categoria=2',
  );

  const products = await screen.findByRole('list', {
    name: 'Productos del catálogo',
  });
  expect(within(products).getByText('Ramo de rosas')).toBeTruthy();
  expect(within(products).getByText(/\$\s*85\.000/)).toBeTruthy();
  fireEvent.click(within(products).getByRole('link'));
  expect(screen.getByTestId('location').textContent).toBe('/producto/3');
  expect(
    screen.getByRole('heading', { name: 'Productos del catálogo' }),
  ).toBeTruthy();
  const hero = screen.getByRole('region', {
    name: 'Flores frescas que hablan por ti',
  });
  expect(
    within(hero).getByRole('link', { name: 'Ver catálogo' }).getAttribute('href'),
  ).toBe('/catalogo');
  expect(
    within(hero).getByRole('link', { name: 'Crear cuenta' }).getAttribute('href'),
  ).toBe(
    '/registro',
  );
  fireEvent.click(within(hero).getByRole('link', { name: 'Ver catálogo' }));
  expect(screen.getByTestId('location').textContent).toBe('/catalogo');
  fireEvent.click(within(hero).getByRole('link', { name: 'Crear cuenta' }));
  expect(screen.getByTestId('location').textContent).toBe('/registro');
  expect(screen.queryByText(/reseñas|calificación promedio|clientes fieles/i)).toBeNull();
});

it('permite consultar el catálogo al no existir un ranking público', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(productResponse()));
  open();
  expect(
    await screen.findByText(
      'La tienda aún no publica un ranking de ventas para visitantes.',
    ),
  ).toBeTruthy();
  expect(screen.queryByText(/Más vendidos/)).toBeNull();
});

it('permite reintentar cuando falla la carga del catálogo', async () => {
  const fetchMock = vi
    .fn()
    .mockRejectedValueOnce(new Error('sin conexión'))
    .mockResolvedValueOnce(productResponse());
  vi.stubGlobal('fetch', fetchMock);
  open();

  const retry = await screen.findByRole('button', { name: 'Reintentar' });
  fireEvent.click(retry);
  expect(await screen.findByText('Ramo de rosas')).toBeTruthy();
});
