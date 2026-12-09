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
  const fetchCatalogo = vi.fn(async (_url: string) => Response.json({
    items: [],
    filtros: { categorias: [], ocasiones: [] },
  }));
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

it('usa las rutas existentes y el banner compartido sin solicitar pedidos administrativos', async () => {
  const fetchCatalogo = abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Cliente uno' }));
  const hero = screen.getByRole('region', { name: '¿A quién sorprendemos hoy, Laura?' });
  expect(within(hero).getByRole('link', { name: 'Mis pedidos' }).getAttribute('href')).toBe('/mis-pedidos');
  expect(within(hero).getByRole('link', { name: 'Ver catálogo' }).getAttribute('href')).toBe('/catalogo');
  expect(screen.getByText('El seguimiento de pedidos aún no está disponible.')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Ver pedido' })).toBeNull();
  const banner = screen.getByRole('region', { name: 'Arma tu ramo a tu medida' });
  expect(within(banner).getByRole('button', { name: 'Personalizar ramo' }).hasAttribute('disabled')).toBe(true);
  await screen.findByText('Por el momento no hay productos disponibles.');
  expect(fetchCatalogo).toHaveBeenCalled();
  expect([...new Set(fetchCatalogo.mock.calls.map(([url]) => String(url)))]).toEqual([
    new URL('/api/productos?pagina=1', window.location.origin).href,
  ]);
});
