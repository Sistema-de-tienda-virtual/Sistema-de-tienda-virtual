// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { ProveedorSesion, useSesion } from '../../src/estado/sesion';
import { InicioTienda } from '../../src/modulos/inicio/vista-inicio-cliente';

function ControlesSesion() {
  const { iniciar, terminar } = useSesion();
  return (
    <>
      <button onClick={() => iniciar('sesion-1', {
        id: 1, nombre: 'Laura Gómez', correo: 'laura@example.test', roles: ['CLIENTE'],
      }, false)}>Cliente uno</button>
      <button onClick={() => iniciar('sesion-2', {
        id: 2, nombre: 'Ana Pérez', correo: 'ana@example.test', roles: ['CLIENTE'],
      }, false)}>Cliente dos</button>
      <button onClick={() => iniciar('sesion-3', {
        id: 3, nombre: 'Personal de tienda', correo: 'personal@example.test', roles: ['EMPLEADO'],
      }, false)}>Empleado</button>
      <button onClick={terminar}>Salir</button>
    </>
  );
}

function abrir() {
  const fetchCatalogo = vi.fn(async (url: string) => (
    String(url).includes('/pedidos/mios')
      ? Response.json([])
      : Response.json({ items: [], filtros: { categorias: [], ocasiones: [] } })
  ));
  vi.stubGlobal('fetch', fetchCatalogo);
  render(
    <MemoryRouter>
      <ProveedorSesion>
        <ControlesSesion />
        <InicioTienda />
      </ProveedorSesion>
    </MemoryRouter>,
  );
  return fetchCatalogo;
}

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

it('muestra el nombre de la sesión activa y retira los datos al cambiar o salir', async () => {
  abrir();
  expect(screen.getByRole('heading', { name: 'Flores frescas que hablan por ti' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cliente uno' }));
  expect(screen.getByRole('heading', { name: '¿A quién sorprendemos hoy, Laura?' })).toBeTruthy();
  expect(screen.getByText('¡Hola de nuevo, Laura!')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cliente dos' }));
  expect(screen.getByRole('heading', { name: '¿A quién sorprendemos hoy, Ana?' })).toBeTruthy();
  expect(screen.queryByText(/Laura/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Salir' }));
  expect(screen.queryByText(/Ana|Seguimiento de tu pedido/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Empleado' }));
  expect(screen.queryByText(/¿A quién sorprendemos/)).toBeNull();
  await screen.findByText('Por el momento no hay productos disponibles.');
});

it('usa las rutas existentes, consulta solo los pedidos propios y el banner compartido', async () => {
  const fetchCatalogo = abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Cliente uno' }));
  const hero = screen.getByRole('region', { name: '¿A quién sorprendemos hoy, Laura?' });
  expect(within(hero).getByRole('link', { name: 'Mis pedidos' }).getAttribute('href')).toBe('/mis-pedidos');
  expect(within(hero).getByRole('link', { name: 'Ver catálogo' }).getAttribute('href')).toBe('/catalogo');
  expect(await screen.findByText(/No tienes pedidos en curso/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Explorar el catálogo' }).getAttribute('href')).toBe('/catalogo');
  expect(screen.queryByRole('link', { name: 'Ver pedido' })).toBeNull();
  const banner = screen.getByRole('region', { name: 'Arma tu ramo a tu medida' });
  expect(within(banner).getByRole('button', { name: 'Personalizar ramo' }).hasAttribute('disabled')).toBe(true);
  await screen.findByText('Por el momento no hay productos disponibles.');
  expect(fetchCatalogo).toHaveBeenCalled();
  const urls = new Set(fetchCatalogo.mock.calls.map(([url]) => new URL(String(url), window.location.origin).pathname));
  expect([...urls].sort()).toEqual(['/api/pedidos/mios', '/api/productos']);
});

it('muestra el avance del pedido en curso más reciente y enlaza a su detalle', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (
    String(url).includes('/pedidos/mios')
      ? Response.json([
        { id: 8, codigo: 'AR-0008', estado: 'ENTREGADO', destinatario: 'Marta', fechaEntrega: '2026-12-01', fechaCreacion: '2026-11-30', total: 1 },
        { id: 9, codigo: 'AR-0009', estado: 'EN_CAMINO', destinatario: 'Rosa', fechaEntrega: '2026-12-10', fechaCreacion: '2026-12-08', total: 1 },
      ])
      : Response.json({ items: [], filtros: { categorias: [], ocasiones: [] } })
  )));
  render(
    <MemoryRouter>
      <ProveedorSesion>
        <ControlesSesion />
        <InicioTienda />
      </ProveedorSesion>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cliente uno' }));
  expect(await screen.findByText('AR-0009')).toBeTruthy();
  expect(screen.queryByText('AR-0008')).toBeNull();
  expect(screen.getByRole('link', { name: 'Ver pedido' }).getAttribute('href')).toBe('/mis-pedidos/9');
  const avance = screen.getByRole('list', { name: 'Avance del pedido' });
  expect(within(avance).getByText('En camino').getAttribute('aria-current')).toBe('step');
});
