// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { AppCarrito } from './app-carrito';
import { almacenSesion } from '../../src/api/almacen-sesion';
import { ProveedorSesion, useSesion } from '../../src/estado/sesion';
import type { Cart, CartLine } from '../../src/modulos/carrito/tipos';
import {
  CarritoDeSesion,
  useCart,
} from '../../src/modulos/carrito/contexto-carrito';

const line: CartLine = {
  id: '51',
  productoId: '1',
  nombre: 'Rosa roja',
  precioUnitario: '8000.00',
  precioUnitarioVigente: '8000.00',
  subtotalBruto: '16000.00',
  subtotalNeto: '16000.00',
  descuento: '0.00',
  promocion: null,
  cantidad: 2,
  imagenUrl: '/imagenes/producto-sin-imagen.png',
  disponibilidad: 'DISPONIBLE',
  stockDisponible: 97,
};
const product = {
  id: '1',
  nombre: line.nombre,
  precio: line.precioUnitario,
  descripcion: 'Rosa individual',
  imagenUrl: line.imagenUrl,
  ocasiones: [],
  disponibilidad: 'DISPONIBLE',
  categoria: { id: '1', nombre: 'Rosas' },
};

function tokenPrueba(id: number) {
  return (
    'prueba.' +
    btoa(
      JSON.stringify({
        jti: 'sesion-' + id,
        exp: 4102444800,
      }),
    ) +
    '.firma'
  );
}

function guardar(id = 1) {
  almacenSesion.guardar(
    {
      token: tokenPrueba(id),
      usuario: {
        id,
        nombre: 'Cliente',
        correo: 'cliente@example.test',
        roles: ['CLIENTE'],
      },
      rolActivo: 'CLIENTE',
    },
    false,
  );
}
function Historial({
  observar,
}: {
  observar: (value: ReturnType<typeof useLocation>) => void;
}) {
  observar(useLocation());
  const navegar = useNavigate();
  return (
    <button type="button" onClick={() => navegar(-1)}>
      Atrás del navegador
    </button>
  );
}

function open(
  path:
    | string
    | { pathname: string; search?: string; state?: unknown } = '/carrito',
  conSesion = true,
  observar?: (value: ReturnType<typeof useLocation>) => void,
) {
  if (conSesion) guardar();
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppCarrito />
      {observar && <Historial observar={observar} />}
    </MemoryRouter>,
  );
}

type Override = (
  url: URL,
  method: string,
) => Response | Promise<Response> | undefined;

function snapshot(items: CartLine[]): Cart {
  const sum = (field: 'subtotalBruto' | 'descuento' | 'subtotalNeto') =>
    items.reduce((total, item) => total + Number(item[field]), 0).toFixed(2);
  return {
    items,
    cantidadTotal: items.reduce((total, item) => total + item.cantidad, 0),
    subtotal: sum('subtotalBruto'),
    descuentoTotal: sum('descuento'),
    total: sum('subtotalNeto'),
    puedeConfirmar:
      items.length > 0 &&
      items.every((item) => item.disponibilidad === 'DISPONIBLE'),
  };
}

function lineWithQuantity(cantidad: number) {
  const amount = (8000 * cantidad).toFixed(2);
  return { ...line, cantidad, subtotalBruto: amount, subtotalNeto: amount };
}

function api(initial: CartLine[] = [], override: Override = () => undefined) {
  let items = initial.map((item) => ({ ...item }));
  const send = vi.fn<typeof fetch>(async (input, options) => {
    const url = new URL(String(input));
    const method = options?.method ?? 'GET';
    const custom = override(url, method);
    if (custom) return custom;
    if (url.pathname.endsWith('/productos/1')) return Response.json(product);
    if (url.pathname.endsWith('/productos'))
      return Response.json({
        items: [product],
        filtros: { categorias: [], ocasiones: [] },
      });
    if (/\/(categorias|ocasiones)$/.test(url.pathname))
      return Response.json({ items: [] });

    if (method === 'POST') {
      const body = JSON.parse(String(options?.body));
      const prior = items[0]?.cantidad ?? 0;
      items = [lineWithQuantity(prior + body.cantidad)];
    } else if (method === 'PUT') {
      const body = JSON.parse(String(options?.body));
      items = body.cantidad === 0 ? [] : [lineWithQuantity(body.cantidad)];
    } else if (method === 'DELETE') {
      items = [];
    }
    return Response.json(snapshot(items));
  });
  vi.stubGlobal('fetch', send);
  return send;
}

function mutations(send: ReturnType<typeof api>) {
  return send.mock.calls.filter(
    ([, options]) => options?.method && options.method !== 'GET',
  );
}

afterEach(() => {
  cleanup();
  almacenSesion.borrar();
  vi.unstubAllGlobals();
});

it('consulta el carrito, muestra imagen, precio unitario y contador', async () => {
  api([line]);
  open();
  expect(screen.getByRole('status').textContent).toBe('Cargando carrito…');
  expect(
    await screen.findByRole('heading', { name: 'Rosa roja' }),
  ).toBeTruthy();
  expect(screen.getByText(/\$\s*8\.000/)).toBeTruthy();
  expect(
    screen.getByRole('img', { name: 'Imagen de producto no disponible' }),
  ).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador')?.textContent,
  ).toBe('2');
});

it('muestra el carrito vacío y conserva los filtros al volver', async () => {
  api();
  open('/carrito?busqueda=rosa&categoriaId=1');
  expect(await screen.findByText(/Tu carrito está vacío/)).toBeTruthy();
  const back = screen.getByRole('link', { name: /Seguir comprando/ });
  expect(back.getAttribute('href')).toBe(
    '/catalogo?busqueda=rosa&categoriaId=1',
  );
  fireEvent.click(back);
  expect(
    (
      await screen.findByRole<HTMLInputElement>('searchbox', {
        name: 'Buscar por nombre',
      })
    ).value,
  ).toBe('rosa');
});

it('agrega desde el detalle, confirma y actualiza el contador', async () => {
  const send = api();
  open('/producto/1?busqueda=rosa');
  await screen.findByRole('link', { name: 'Carrito (0)' });
  const field = await screen.findByRole('spinbutton', { name: 'Cantidad' });
  fireEvent.change(field, { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  expect(
    await screen.findByText('¡Producto agregado al carrito!'),
  ).toBeTruthy();
  expect(
    screen.getByText('Unidades en el carrito').nextElementSibling?.textContent,
  ).toBe('3');
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador')?.textContent,
  ).toBe('3');
  expect(
    screen.getByRole('link', { name: 'Ver carrito' }).getAttribute('href'),
  ).toBe('/carrito?busqueda=rosa');
  expect(JSON.parse(String(mutations(send)[0]?.[1]?.body))).toEqual({
    productoId: '1',
    cantidad: 3,
  });
});

it('rechaza cantidad inválida y deja reintentar tras el error de stock', async () => {
  let fail = true;
  const send = api([], (_url, method) => {
    if (method !== 'POST' || !fail) return;
    fail = false;
    return Response.json(
      { error: { mensaje: 'Solo hay 1 unidad disponible.' } },
      { status: 409 },
    );
  });
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (0)' });
  const field = await screen.findByRole('spinbutton', { name: 'Cantidad' });
  const button = screen.getByRole('button', { name: 'Agregar al carrito' });
  fireEvent.change(field, { target: { value: '0' } });
  fireEvent.click(button);
  expect((await screen.findByRole('alert')).textContent).toContain(
    'cantidad entera',
  );
  expect(mutations(send)).toHaveLength(0);
  fireEvent.change(field, { target: { value: '2' } });
  fireEvent.click(button);
  expect(await screen.findByText('Solo hay 1 unidad disponible.')).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador')?.textContent,
  ).toBe('0');
  expect(screen.queryByText(/Producto agregado al carrito/)).toBeNull();
  fireEvent.change(field, { target: { value: '1' } });
  fireEvent.click(button);
  expect(
    await screen.findByText('¡Producto agregado al carrito!'),
  ).toBeTruthy();
});

it('bloquea envíos repetidos mientras la petición está pendiente', async () => {
  let complete: (value: Response) => void = () => {};
  const send = api([], (_url, method) =>
    method === 'POST'
      ? new Promise<Response>((resolve) => {
          complete = resolve;
        })
      : undefined,
  );
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (0)' });
  const button = await screen.findByRole<HTMLButtonElement>('button', {
    name: 'Agregar al carrito',
  });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(button.disabled).toBe(true);
  expect(button.textContent).toMatch(/Agregando/);
  expect(screen.getByRole('status').textContent).toMatch(/Procesando/);
  expect(
    screen.getByRole('link', { name: 'Carrito de compras' }).textContent,
  ).toContain('0');
  expect(mutations(send)).toHaveLength(1);
  await act(async () => {
    complete(Response.json(snapshot([line])));
  });
  expect(
    await screen.findByText('¡Producto agregado al carrito!'),
  ).toBeTruthy();
});

it('aumenta, disminuye y valida la edición de cantidad', async () => {
  const send = api([line]);
  open();
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Aumentar cantidad de Rosa roja',
    }),
  );
  await waitFor(() =>
    expect(
      screen
        .getByRole('link', { name: 'Carrito de compras' })
        .querySelector('.tienda-carrito__contador')?.textContent,
    ).toBe('3'),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Disminuir cantidad de Rosa roja' }),
  );
  await waitFor(() =>
    expect(
      screen
        .getByRole('link', { name: 'Carrito de compras' })
        .querySelector('.tienda-carrito__contador')?.textContent,
    ).toBe('2'),
  );
  fireEvent.change(
    screen.getByRole('spinbutton', { name: 'Cantidad de Rosa roja' }),
    { target: { value: '1.5' } },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(
    await screen.findByText(
      'Ingresa una cantidad entera entre cero y el máximo permitido.',
    ),
  ).toBeTruthy();
  expect(mutations(send)).toHaveLength(2);
});

it('pide confirmación, permite cancelar y vacía la última línea al confirmar', async () => {
  const send = api([line]);
  open();
  const remove = await screen.findByRole('button', {
    name: 'Eliminar Rosa roja',
  });
  fireEvent.click(remove);
  const dialog = screen.getByRole('dialog', { name: '¿Eliminar Rosa roja?' });
  const cancelar = within(dialog).getByRole('button', { name: 'Cancelar' });
  const confirmar = within(dialog).getByRole('button', {
    name: 'Confirmar eliminación',
  });
  expect(document.activeElement).toBe(cancelar);
  fireEvent.keyDown(cancelar, { key: 'Tab', shiftKey: true });
  expect(document.activeElement).toBe(confirmar);
  fireEvent.keyDown(confirmar, { key: 'Tab' });
  expect(document.activeElement).toBe(cancelar);
  fireEvent.click(cancelar);
  expect(document.activeElement).toBe(remove);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(mutations(send)).toHaveLength(0);

  fireEvent.click(remove);
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Confirmar eliminación',
    }),
  );
  expect(await screen.findByText(/Tu carrito está vacío/)).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador')?.textContent,
  ).toBe('0');
  expect(mutations(send)[0]?.[1]?.method).toBe('DELETE');
});

it('muestra error de conexión del GET y permite reintentar', async () => {
  let fail = true;
  api([line], (url, method) => {
    if (method === 'GET' && url.pathname.endsWith('/carrito') && fail) {
      fail = false;
      return Promise.reject(new Error('fallo de conexión'));
    }
  });
  open();
  expect(
    await screen.findByText('No se pudo consultar el carrito.'),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(
    await screen.findByRole('heading', { name: 'Rosa roja' }),
  ).toBeTruthy();
});

it('muestra el resumen y la promoción con los importes recibidos, sin recalcularlos', async () => {
  const promoted = {
    ...line,
    precioUnitarioVigente: '7200.25',
    descuento: '1599.50',
    subtotalNeto: '14400.50',
    promocion: { id: '1', descripcion: 'Bienvenida', porcentaje: '10.00' },
  };
  api([promoted]);
  open();
  const summary = await screen.findByRole('region', {
    name: 'Resumen de compra',
  });
  expect(within(summary).getByText('Total')).toBeTruthy();
  expect(within(summary).getByText(/14\.400,50/)).toBeTruthy();
  expect(within(summary).getByText(/1\.599,50/)).toBeTruthy();
  expect(screen.getByText(/Bienvenida/)).toBeTruthy();
  expect(screen.getByText(/7\.200,25/)).toBeTruthy();
});

it('muestra el importe exacto de un carrito grande sin descuentos', async () => {
  api([line], (url) =>
    url.pathname.endsWith('/carrito')
      ? Response.json({ ...snapshot([line]), total: '21474836469978525163.53' })
      : undefined,
  );
  open();
  const summary = await screen.findByRole('region', {
    name: 'Resumen de compra',
  });
  expect(
    within(summary).getByText(/21\.474\.836\.469\.978\.525\.163,53/),
  ).toBeTruthy();
  expect(within(summary).queryByText('Descuento total')).toBeNull();
});

it('muestra cero con el carrito vacío y anuncia los cambios del resumen', async () => {
  api();
  open();
  const summary = await screen.findByRole('region', {
    name: 'Resumen de compra',
  });
  expect(within(summary).getAllByText(/\$\s*0/)).toHaveLength(2);
  expect(summary.getAttribute('aria-live')).toBe('polite');
});

it('permite reducir una línea con stock insuficiente y avisa que el total es estimado', async () => {
  const send = api([
    { ...line, disponibilidad: 'STOCK_INSUFICIENTE', stockDisponible: 1 },
  ]);
  open();
  expect(await screen.findByText(/Stock insuficiente/)).toBeTruthy();
  expect(screen.getByText(/Total estimado/)).toBeTruthy();
  const more = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Aumentar cantidad de Rosa roja',
  });
  expect(more.disabled).toBe(true);
  fireEvent.click(
    screen.getByRole('button', { name: 'Disminuir cantidad de Rosa roja' }),
  );
  expect(await screen.findByText('Cantidad actualizada.')).toBeTruthy();
  expect(JSON.parse(String(mutations(send)[0]?.[1]?.body))).toEqual({
    cantidad: 1,
  });
  expect(screen.queryByText(/Total estimado/)).toBeNull();
});

it('retira el aviso de éxito anterior cuando falla una actualización de cantidad', async () => {
  let rejectNextChange = false;
  api([line], (_url, method) => {
    if (method === 'PUT' && rejectNextChange) {
      rejectNextChange = false;
      return Response.json(
        { error: { mensaje: 'Solo hay 1 unidad disponible.' } },
        { status: 409 },
      );
    }
    return undefined;
  });
  open();
  await screen.findByRole('heading', { name: 'Rosa roja' });

  fireEvent.click(
    screen.getByRole('button', { name: 'Disminuir cantidad de Rosa roja' }),
  );
  expect(await screen.findByText('Cantidad actualizada.')).toBeTruthy();

  rejectNextChange = true;
  fireEvent.click(
    screen.getByRole('button', { name: 'Aumentar cantidad de Rosa roja' }),
  );
  expect(
    await screen.findByText('Solo hay 1 unidad disponible.'),
  ).toBeTruthy();
  expect(screen.queryByText('Cantidad actualizada.')).toBeNull();
});

it('actualiza el total tras agregar, editar o confirmar la eliminación', async () => {
  api();
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (0)' });
  fireEvent.click(
    await screen.findByRole('button', { name: 'Agregar al carrito' }),
  );
  const confirmacion = await screen.findByRole('region', {
    name: 'Resumen del carrito',
  });
  expect(within(confirmacion).getAllByText(/8\.000/)).toHaveLength(2);
  fireEvent.click(screen.getByRole('link', { name: 'Ver carrito' }));
  const summary = await screen.findByRole('region', {
    name: 'Resumen de compra',
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Aumentar cantidad de Rosa roja' }),
  );
  expect(await within(summary).findAllByText(/16\.000/)).toHaveLength(2);

  fireEvent.click(screen.getByRole('button', { name: 'Eliminar Rosa roja' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Cancelar',
    }),
  );
  expect(within(summary).getAllByText(/16\.000/)).toHaveLength(2);

  fireEvent.click(screen.getByRole('button', { name: 'Eliminar Rosa roja' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Confirmar eliminación',
    }),
  );
  expect(await within(summary).findAllByText(/\$\s*0/)).toHaveLength(2);
});

function CartProbe() {
  const { cart, add } = useCart();
  return (
    <>
      <button onClick={() => void add('1', 1)}>Probar agregado</button>
      <output>{cart?.total}</output>
    </>
  );
}

it('una lectura tardía no reemplaza los importes confirmados por una mutación', async () => {
  let finish: (value: Response) => void = () => {};
  const send = api([], (url, method) =>
    url.pathname.endsWith('/carrito') && method === 'GET'
      ? new Promise<Response>((resolve) => {
          finish = resolve;
        })
      : undefined,
  );
  guardar();
  render(
    <ProveedorSesion>
      <CarritoDeSesion>
        <CartProbe />
      </CarritoDeSesion>
    </ProveedorSesion>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Probar agregado' }));
  expect(await screen.findByText('8000.00')).toBeTruthy();
  expect(mutations(send)).toHaveLength(1);
  await act(async () => finish(Response.json(snapshot([]))));
  expect(screen.getByText('8000.00')).toBeTruthy();
});

it('envía a ingreso sin sesión y el detalle conserva el retorno oficial', async () => {
  const send = api();
  open('/producto/1?busqueda=rosa', false);
  const agregar = await screen.findByRole('link', {
    name: 'Agregar al carrito',
  });
  expect(agregar.getAttribute('href')).toBe('/ingresar');
  expect(mutations(send)).toHaveLength(0);
  fireEvent.click(agregar);
  expect(
    await screen.findByRole('heading', { name: 'Iniciar sesión' }),
  ).toBeTruthy();
});

it('confirma una disminución a cero mediante PUT', async () => {
  const send = api([lineWithQuantity(1)]);
  open();
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Disminuir cantidad de Rosa roja',
    }),
  );
  expect(mutations(send)).toHaveLength(0);
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Confirmar eliminación',
    }),
  );
  await waitFor(() =>
    expect(
      screen
        .getByRole('link', { name: 'Carrito de compras' })
        .querySelector('.tienda-carrito__contador')?.textContent,
    ).toBe('0'),
  );
  expect(mutations(send)[0]?.[1]).toMatchObject({
    method: 'PUT',
    body: '{"cantidad":0}',
  });
});

function CambiarSesion() {
  const { iniciar } = useSesion();
  return (
    <button
      onClick={() =>
        iniciar(
          tokenPrueba(2),
          {
            id: 2,
            nombre: 'Otro cliente',
            correo: 'otro@example.test',
            roles: ['CLIENTE'],
          },
          false,
        )
      }
    >
      Cambiar sesión
    </button>
  );
}

it('descarta una respuesta tardía de la sesión anterior', async () => {
  guardar();
  let responder: (value: Response) => void = () => {};
  vi.stubGlobal(
    'fetch',
    vi.fn((_input, init) => {
      if (init.headers.Authorization === 'Bearer ' + tokenPrueba(1)) {
        return new Promise<Response>((resolve) => {
          responder = resolve;
        });
      }
      return Promise.resolve(Response.json(snapshot([lineWithQuantity(3)])));
    }),
  );
  render(
    <ProveedorSesion>
      <CambiarSesion />
      <CarritoDeSesion>
        <CartProbe />
      </CarritoDeSesion>
    </ProveedorSesion>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar sesión' }));
  expect(await screen.findByText('24000.00')).toBeTruthy();
  await act(async () =>
    responder(Response.json(snapshot([lineWithQuantity(1)]))),
  );
  expect(screen.queryByText('8000.00')).toBeNull();
  expect(screen.getByText('24000.00')).toBeTruthy();
});

it('ajusta la cantidad en el detalle sin escribir hasta enviar una sola solicitud', async () => {
  const send = api();
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (0)' });
  const decremento = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Disminuir cantidad',
  });
  const incremento = screen.getByRole('button', { name: 'Aumentar cantidad' });
  const cantidad = screen.getByRole<HTMLInputElement>('spinbutton', {
    name: 'Cantidad',
  });
  expect(decremento.disabled).toBe(true);
  fireEvent.click(incremento);
  fireEvent.click(incremento);
  fireEvent.click(decremento);
  expect(cantidad.value).toBe('2');
  expect(mutations(send)).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  expect(
    (await screen.findByText('Unidades en el carrito')).nextElementSibling
      ?.textContent,
  ).toBe('2');
  expect(mutations(send)).toHaveLength(1);
  expect(JSON.parse(String(mutations(send)[0]?.[1]?.body))).toEqual({
    productoId: '1',
    cantidad: 2,
  });
});

it('distingue V02/V03 de C02/C03 con la sesión cliente', async () => {
  api();
  open('/catalogo', false);
  const visitorCategory = await screen.findByRole('group', {
    name: 'Tipo de flor',
  });
  expect(
    await within(visitorCategory).findByRole('radio', { name: 'Todas' }),
  ).toBeTruthy();
  expect(
    screen.queryByText('Descubre momentos especiales en cada arreglo'),
  ).toBeNull();
  cleanup();
  open('/catalogo');
  expect(
    await screen.findByText('Descubre momentos especiales en cada arreglo'),
  ).toBeTruthy();
  expect(await screen.findByRole('list', { name: 'Categorías' })).toBeTruthy();
  fireEvent.click(
    await screen.findByRole('link', {
      name: 'Ver opciones de compra de Rosa roja',
    }),
  );
  const cantidad = await screen.findByRole('spinbutton', { name: 'Cantidad' });
  expect(cantidad.closest('.detalle-c03')).toBeTruthy();
  cleanup();
  almacenSesion.borrar();
  open('/producto/1', false);
  const entrar = await screen.findByRole('link', {
    name: 'Agregar al carrito',
  });
  expect(entrar.closest('.detalle-c03')).toBeNull();
});

it('C04 presenta solo lo agregado, restaura el historial sin POST y oculta datos al cambiar sesión', async () => {
  const send = api([lineWithQuantity(2)]);
  let historial: ReturnType<typeof useLocation> | undefined;
  open('/producto/1?busqueda=rosa', true, (valor) => {
    historial = valor;
  });
  await screen.findByRole('link', { name: 'Carrito (2)' });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  const titulo = await screen.findByRole('heading', {
    name: '¡Producto agregado al carrito!',
  });
  expect(document.activeElement).toBe(titulo);
  expect(screen.getByText('Cantidad agregada: 1')).toBeTruthy();
  expect(screen.getByText('Cantidad total en esta línea: 3')).toBeTruthy();
  expect(
    within(
      screen.getByRole('region', { name: 'Resumen del carrito' }),
    ).getAllByText(/24\.000/),
  ).toHaveLength(2);
  const entrada = historial!;
  expect(entrada.pathname).toBe('/carrito/producto-agregado');
  fireEvent.click(screen.getByRole('button', { name: 'Atrás del navegador' }));
  await screen.findByRole('heading', { name: 'Rosa roja' });
  expect(mutations(send)).toHaveLength(1);

  cleanup();
  open(entrada, false);
  expect(await screen.findByText('Cantidad agregada: 1')).toBeTruthy();
  expect(mutations(send)).toHaveLength(1);
  act(() => {
    guardar(2);
    window.dispatchEvent(new Event('storage'));
  });
  expect(
    await screen.findByRole('heading', { name: 'Confirmación no disponible' }),
  ).toBeTruthy();
  expect(screen.queryByText('Cantidad agregada: 1')).toBeNull();
  act(() => {
    almacenSesion.borrar();
    window.dispatchEvent(new Event('storage'));
  });
  expect(
    await screen.findByRole('heading', { name: 'Iniciar sesión' }),
  ).toBeTruthy();
  expect(mutations(send)).toHaveLength(1);
});

it('C04 protege la ruta y ofrece recuperación al entrar directamente como cliente', async () => {
  const send = api();
  open('/carrito/producto-agregado', false);
  expect(
    await screen.findByRole('heading', { name: 'Iniciar sesión' }),
  ).toBeTruthy();
  cleanup();
  open('/carrito/producto-agregado');
  expect(
    await screen.findByRole('heading', { name: 'Confirmación no disponible' }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole('link', { name: 'Ver carrito' }));
  expect(
    await screen.findByRole('heading', { name: 'Carrito de compras' }),
  ).toBeTruthy();
  expect(mutations(send)).toHaveLength(0);
});

it('C04 conserva los totales exactos del servidor y calcula el importe agregado con el precio vigente', async () => {
  const carrito: Cart = {
    items: [
      {
        ...line,
        cantidad: 5,
        precioUnitario: '15.00',
        precioUnitarioVigente: '12.34',
        subtotalBruto: '75.00',
        descuento: '13.30',
        subtotalNeto: '61.70',
      },
    ],
    cantidadTotal: 5,
    subtotal: '75.00',
    descuentoTotal: '13.30',
    total: '61.70',
    puedeConfirmar: true,
  };
  const send = api([], (_url, method) =>
    method === 'POST' ? Response.json(carrito) : undefined,
  );
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (0)' });
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Cantidad' }), {
    target: { value: '3' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  const resumen = await screen.findByRole('region', {
    name: 'Resumen del carrito',
  });
  expect(screen.getByText(/\$\s*37,02/)).toBeTruthy();
  expect(within(resumen).getByText(/\$\s*13,30/)).toBeTruthy();
  expect(within(resumen).getByText(/\$\s*61,70/)).toBeTruthy();
  expect(mutations(send)).toHaveLength(1);
});

it('valida la cantidad visitante y conserva un retorno interno sin escribir el carrito', async () => {
  const send = api();
  const observar = vi.fn();
  open('/producto/1?busqueda=rosa', false, observar);

  const quantity = await screen.findByRole('spinbutton', { name: 'Cantidad' });
  const agregar = screen.getByRole('link', { name: 'Agregar al carrito' });
  fireEvent.change(quantity, { target: { value: '2147483648' } });
  fireEvent.click(agregar);
  expect(screen.getByRole('alert').textContent).toMatch(/cantidad entera/);
  expect(document.activeElement).toBe(quantity);

  fireEvent.change(quantity, { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
  expect((quantity as HTMLInputElement).value).toBe('2');
  fireEvent.click(agregar);

  expect(observar).toHaveBeenLastCalledWith(
    expect.objectContaining({
      pathname: '/ingresar',
      state: { desde: '/producto/1?busqueda=rosa&cantidad=2' },
    }),
  );
  expect(mutations(send)).toHaveLength(0);
});

it('recupera en C03 una cantidad validada del retorno de V03', async () => {
  const send = api();
  open('/producto/1?busqueda=rosa&cantidad=2');
  const quantity = await screen.findByRole('spinbutton', { name: 'Cantidad' });
  expect((quantity as HTMLInputElement).value).toBe('2');
  expect(
    screen
      .getByRole('link', { name: /Volver al cat.logo/ })
      .getAttribute('href'),
  ).toBe('/catalogo?busqueda=rosa');
  expect(mutations(send)).toHaveLength(0);
});

it('reutiliza el carrito entre C02, C03 y C05 y limpia el contador al cambiar sesion', async () => {
  let lecturas = 0;
  let responder = (_response: Response) => {};
  const send = api([], (url, method) => {
    if (!url.pathname.endsWith('/carrito') || method !== 'GET') return;
    lecturas++;
    if (lecturas === 1) return Response.json(snapshot([lineWithQuantity(7)]));
    return new Promise<Response>((resolve) => {
      responder = resolve;
    });
  });
  open('/catalogo?categoria=1');
  const badge = () =>
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador');
  const opciones = await screen.findByRole('link', {
    name: 'Ver opciones de compra de Rosa roja',
  });
  expect(badge()?.textContent).toBe('7');
  fireEvent.click(opciones);
  await screen.findByRole('spinbutton', { name: 'Cantidad' });
  fireEvent.click(screen.getByRole('link', { name: 'Carrito de compras' }));
  await screen.findByRole('heading', { name: 'Carrito de compras' });
  expect(lecturas).toBe(1);

  act(() => {
    guardar(2);
    window.dispatchEvent(new Event('storage'));
  });
  expect(badge()).toBeNull();
  expect(screen.queryByText('Rosa roja')).toBeNull();
  await act(async () =>
    responder(Response.json(snapshot([lineWithQuantity(2)]))),
  );
  expect(badge()?.textContent).toBe('2');
  expect(lecturas).toBe(2);
  expect(mutations(send)).toHaveLength(0);
});

it('mantiene el contador y el detalle si la respuesta exitosa no confirma la linea', async () => {
  const send = api([line], (_url, method) =>
    method === 'POST'
      ? Response.json(
          snapshot([
            {
              ...lineWithQuantity(8),
              productoId: '99',
            },
          ]),
        )
      : undefined,
  );
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (2)' });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /No se pudo confirmar/,
  );
  expect(screen.getByRole('heading', { name: 'Rosa roja' })).toBeTruthy();
  expect(
    screen.getByRole('link', { name: 'Carrito de compras' }).textContent,
  ).toContain('2');
  expect(mutations(send)).toHaveLength(1);
});

it('retira el contador y la compra autenticada cuando expira la sesion al agregar', async () => {
  const send = api([line], (_url, method) =>
    method === 'POST'
      ? Response.json({ error: { codigo: 'SESION_EXPIRADA' } }, { status: 401 })
      : undefined,
  );
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (2)' });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  const visitante = await screen.findByRole('link', {
    name: 'Agregar al carrito',
  });
  expect(visitante.getAttribute('href')).toBe('/ingresar');
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador'),
  ).toBeNull();
  expect(mutations(send)).toHaveLength(1);
});

it('ignora una incorporacion exitosa tardia tras cambiar la sesion', async () => {
  let responder = (_response: Response) => {};
  const send = api([line], (_url, method) =>
    method === 'POST'
      ? new Promise<Response>((resolve) => {
          responder = resolve;
        })
      : undefined,
  );
  open('/producto/1');
  await screen.findByRole('link', { name: 'Carrito (2)' });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
  expect(mutations(send)).toHaveLength(1);

  act(() => {
    guardar(2);
    window.dispatchEvent(new Event('storage'));
  });
  await screen.findByRole('link', { name: 'Carrito (2)' });
  await act(async () =>
    responder(Response.json(snapshot([lineWithQuantity(8)]))),
  );
  expect(screen.getByRole('heading', { name: 'Rosa roja' })).toBeTruthy();
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador')?.textContent,
  ).toBe('2');
  expect(screen.queryByText(/Producto agregado al carrito/)).toBeNull();
});

it.each([
  { linea: null },
  { linea: { ...line, precioUnitarioVigente: 'inválido' } },
  { cantidadAgregada: 3 },
])(
  'C04 rechaza un estado de confirmación incompleto o inválido',
  async (overrides) => {
    const send = api([line]);
    open({
      pathname: '/carrito/producto-agregado',
      search: '?categoria=1&busqueda=rosa',
      state: {
        sesionId: 'sesion-1',
        linea: line,
        cantidadAgregada: 1,
        carrito: snapshot([line]),
        ...overrides,
      },
    });
    expect(
      await screen.findByRole('heading', {
        name: 'Confirmación no disponible',
      }),
    ).toBeTruthy();
    expect(screen.queryByText('Rosa roja')).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Continuar comprando' })
        .getAttribute('href'),
    ).toBe('/catalogo?categoria=1&busqueda=rosa');
    expect(mutations(send)).toHaveLength(0);
  },
);

it('C04 conserva la incorporación en historial y presenta el resumen vigente del carrito', async () => {
  let cargar = (_respuesta: Response) => {};
  const send = api([], (url, method) =>
    url.pathname.endsWith('/carrito') && method === 'GET'
      ? new Promise<Response>((resolve) => {
          cargar = resolve;
        })
      : undefined,
  );
  open({
    pathname: '/carrito/producto-agregado',
    state: {
      sesionId: 'sesion-1',
      linea: lineWithQuantity(4),
      cantidadAgregada: 2,
      carrito: snapshot([lineWithQuantity(4)]),
    },
  });
  expect(
    await screen.findByText('Importes al momento de agregar.'),
  ).toBeTruthy();
  const units = await screen.findByText('Unidades en el carrito');
  expect(units.nextElementSibling?.textContent).toBe('4');
  await act(async () => cargar(Response.json(snapshot([lineWithQuantity(1)]))));
  expect(units.nextElementSibling?.textContent).toBe('1');
  expect(screen.getByText('Cantidad agregada: 2')).toBeTruthy();
  expect(screen.getByText('Cantidad total en esta línea: 4')).toBeTruthy();
  expect(screen.queryByText('Importes al momento de agregar.')).toBeNull();
  expect(mutations(send)).toHaveLength(0);
});

it('C05 bloquea la edici?n durante PUT y recupera la cantidad confirmada si falla', async () => {
  let respond = (_response: Response) => {};
  const send = api([line], (_url, method) =>
    method === 'PUT'
      ? new Promise<Response>((resolve) => {
          respond = resolve;
        })
      : undefined,
  );
  open();
  const field = await screen.findByRole<HTMLInputElement>('spinbutton', {
    name: 'Cantidad de Rosa roja',
  });
  fireEvent.change(field, { target: { value: '5' } });
  const save = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Guardar',
  });
  fireEvent.click(save);
  fireEvent.click(save);
  expect(field.disabled).toBe(true);
  expect(save.disabled).toBe(true);
  expect(screen.getByRole('status').textContent).toMatch(/Guardando cantidad/);
  expect(mutations(send)).toHaveLength(1);
  await act(async () =>
    respond(
      Response.json(
        { error: { mensaje: 'Stock insuficiente.' } },
        { status: 409 },
      ),
    ),
  );
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(field.value).toBe('2');
  expect(field.disabled).toBe(false);
  expect(
    screen
      .getByRole('link', { name: 'Carrito de compras' })
      .querySelector('.tienda-carrito__contador')?.textContent,
  ).toBe('2');
});
