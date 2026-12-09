// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { FormularioPromocion, ListadoPromociones } from '../src/modulos/promociones/pantallas';

const producto = { id: '1', nombre: 'Rosa roja' };
const promocion = { id: '7', nombre: 'Temporada', inicio: '2026-12-01', fin: '2026-12-03', porcentaje: '20.25', productos: [producto], vigencia: 'ACTIVA' };
const conflicto = { error: { codigo: 'PROMOCIONES_SUPERPUESTAS', mensaje: 'Hay una promoción activa', detalles: [
  { campo: 'productos', mensaje: 'Periodo ocupado', producto: producto.nombre, promocion: 'Campaña existente', inicio: promocion.inicio, fin: promocion.fin },
] } };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function abrir(ruta: string) {
  render(<MemoryRouter initialEntries={[ruta]}><Routes>
    <Route path="/admin/promociones" element={<ListadoPromociones />} />
    <Route path="/admin/promociones/nueva" element={<FormularioPromocion />} />
    <Route path="/admin/promociones/:id/editar" element={<FormularioPromocion />} />
  </Routes></MemoryRouter>);
}

it('presenta AD40 con datos y enlaces a la creación y edición', async () => {
  const consultar = vi.fn(async () => Response.json([promocion]));
  vi.stubGlobal('fetch', consultar);
  abrir('/admin/promociones');
  expect(await screen.findByRole('rowheader', { name: /Temporada/ })).toBeTruthy();
  expect(within(screen.getByRole('table')).getByText('Activa')).toBeTruthy();
  const tarjeta = within(screen.getByRole('list', { name: 'Listado de promociones' })).getByRole('listitem');
  expect(within(tarjeta).getByRole('heading', { name: promocion.nombre })).toBeTruthy();
  expect(within(tarjeta).getByText('20,25 % de descuento')).toBeTruthy();
  expect(within(tarjeta).getByText(producto.nombre)).toBeTruthy();
  expect(within(tarjeta).getByText('Vigencia')).toBeTruthy();
  expect(within(tarjeta).getByText('Activa')).toBeTruthy();
  expect(within(tarjeta).getByRole('link', { name: 'Editar promoción: Temporada' }).getAttribute('href')).toBe('/admin/promociones/7/editar');
  expect(consultar).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('link', { name: 'Editar Temporada' }).getAttribute('href')).toBe('/admin/promociones/7/editar');
  expect(screen.getByRole('link', { name: /Nueva promoción/ }).getAttribute('href')).toBe('/admin/promociones/nueva');
});

it.each(['Corregir promoción', 'Volver al listado'])('AD42 permite %s sin repetir la escritura', async (accion) => {
  const escrituras: RequestInit[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: URL, opciones: RequestInit) => {
    if (url.pathname.endsWith('/admin/productos')) return Response.json([{ ...producto, id: 1 }]);
    if (opciones.method === 'PUT') {
      escrituras.push(opciones);
      return Response.json(conflicto, { status: 409 });
    }
    if (url.pathname.endsWith('/7')) return Response.json(promocion);
    return Response.json([]);
  }));
  abrir('/admin/promociones/7/editar');
  const nombre = await screen.findByLabelText('Nombre de la promoción');
  fireEvent.change(nombre, { target: { value: 'Campaña corregible' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar promoción' }));
  await screen.findByRole('heading', { name: 'Hay una promoción activa' });
  const heading = screen.getByRole('heading', { name: 'Rosa roja ya tiene una promoción' });
  expect(document.activeElement).toBe(heading);
  expect(screen.getByText(/Campaña existente/)).toBeTruthy();
  fireEvent.click(screen.getByText(accion));
  if (accion === 'Corregir promoción') {
    const recuperado = await screen.findByLabelText<HTMLInputElement>('Nombre de la promoción');
    expect(recuperado.value).toBe('Campaña corregible');
    expect(document.activeElement).toBe(recuperado);
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: producto.nombre }).checked).toBe(true);
  } else {
    expect(await screen.findByText('No hay promociones')).toBeTruthy();
  }
  expect(escrituras).toHaveLength(1);
  expect(JSON.parse(String(escrituras[0].body)).nombre).toBe('Campaña corregible');
});

it.each([
  ['/admin/promociones/nueva', 'POST', '0.01', 'Promoción creada.'],
  ['/admin/promociones/7/editar', 'PUT', '99.99', 'Promoción actualizada.'],
])('AD41 valida el porcentaje en %s y guarda con %s', async (ruta, metodo, valido, aviso) => {
  const fetch = vi.fn(async (url: URL, opciones: RequestInit) => {
    if (url.pathname.endsWith('/admin/productos')) return Response.json([{ ...producto, id: 1 }]);
    if (opciones.method === metodo) return Response.json(promocion, { status: metodo === 'POST' ? 201 : 200 });
    return Response.json(url.pathname.endsWith('/7') ? promocion : [promocion]);
  });
  vi.stubGlobal('fetch', fetch);
  abrir(ruta);
  const campo = await screen.findByLabelText<HTMLInputElement>('Porcentaje de descuento');
  expect(campo.getAttribute('aria-describedby')).toBeTruthy();
  expect(screen.getByText('Ingresa un porcentaje mayor que 0 y menor que 100 con máximo dos decimales')).toBeTruthy();
  if (metodo === 'POST') {
    fireEvent.change(screen.getByLabelText('Nombre de la promoción'), { target: { value: promocion.nombre } });
    fireEvent.click(screen.getByRole('checkbox', { name: producto.nombre }));
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: promocion.inicio } });
    fireEvent.change(screen.getByLabelText('Fecha de fin'), { target: { value: promocion.fin } });
  }

  const guardar = screen.getByRole('button', { name: 'Guardar promoción' });
  for (const invalido of ['0', '100', '100.01', '0.001', '1.000']) {
    fireEvent.change(campo, { target: { value: invalido } });
    fireEvent.click(guardar);
    expect(fetch.mock.calls.filter(([, opciones]) => opciones.method === metodo)).toHaveLength(0);
  }

  fireEvent.change(campo, { target: { value: valido } });
  expect(campo.checkValidity()).toBe(true);
  fireEvent.click(guardar);
  await waitFor(() => expect(screen.getByText(aviso)).toBeTruthy());
  const escritura = fetch.mock.calls.find(([, opciones]) => opciones.method === metodo);
  expect(JSON.parse(String(escritura?.[1].body))).toMatchObject({ porcentaje: valido, productos: ['1'] });
});
