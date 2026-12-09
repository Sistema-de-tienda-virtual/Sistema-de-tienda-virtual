import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemsDelPedido, mensajeFranja } from '../../src/modulos/pedidos/checkout.js';
import { crearPedido } from '../../src/modulos/pedidos/esquemas.js';

const validos = {
  telefonoDestinatario: '300 123 4567',
  idZona: '1',
  direccion: 'Calle 10 # 5-20',
  barrio: 'Centro',
  ciudad: 'Neiva',
  fechaEntrega: '2099-02-14',
  idFranja: 2,
  metodoPago: 'CONTRAENTREGA',
};
const errores = (cuerpo) => Object.fromEntries(crearPedido.safeParse(cuerpo).error.issues.map((i) => [i.path[0], i.message]));

test('RN-13: los ítems del pedido llevan el precio neto vigente y van ordenados por producto', () => {
  const carrito = {
    items: [
      { productoId: '12', cantidad: 2, precioUnitarioVigente: '45000.00' },
      { productoId: '3', cantidad: 1, precioUnitarioVigente: '18900.50' },
    ],
  };
  assert.deepEqual(itemsDelPedido(carrito), [
    { idProducto: 3, cantidad: 1, precioUnitario: 18900.5 },
    { idProducto: 12, cantidad: 2, precioUnitario: 45000 },
  ]);
});

test('HU-024 CA-3 y RN-G1: mensaje de la franja que no se puede usar', () => {
  assert.equal(mensajeFranja({ estado: 'ACTIVA', disponible: true, motivo: null }), null);
  assert.match(mensajeFranja({ estado: 'ACTIVA', disponible: false, motivo: 'SIN_CUPO' }), /no tiene cupo/);
  assert.match(mensajeFranja({ estado: 'ACTIVA', disponible: false, motivo: 'HORA_PASADA' }), /ya empezó/);
  assert.match(mensajeFranja({ estado: 'INACTIVA', disponible: true, motivo: null }), /no está disponible/);
});

test('HU-023 CA-2: «para mí» no exige nombre y normaliza los datos', () => {
  const datos = crearPedido.parse({ ...validos, referencia: '  ', dedicatoria: ' Feliz día ' });
  assert.equal(datos.paraOtraPersona, false);
  assert.equal(datos.nombreDestinatario, null);
  assert.equal(datos.referencia, null);
  assert.equal(datos.dedicatoria, 'Feliz día');
  assert.equal(datos.idZona, 1);
});

test('HU-023 CA-1 y CA-3 / HU-026 CA-2: señala los campos faltantes', () => {
  assert.deepEqual(errores({ ...validos, paraOtraPersona: true }), { nombreDestinatario: 'El nombre del destinatario es obligatorio.' });
  const faltan = errores({ fechaEntrega: '2099-02-14' });
  for (const campo of ['telefonoDestinatario', 'idZona', 'direccion', 'barrio', 'ciudad', 'idFranja', 'metodoPago']) {
    assert.ok(faltan[campo], campo);
  }
  assert.match(errores({ ...validos, telefonoDestinatario: '12ab' }).telefonoDestinatario, /teléfono válido/);
  assert.match(errores({ ...validos, fechaEntrega: '2000-01-01' }).fechaEntrega, /anterior a hoy/);
});

test('HU-025 / RN-44: la dedicatoria admite máximo 200 caracteres', () => {
  assert.equal(crearPedido.safeParse({ ...validos, dedicatoria: 'a'.repeat(200) }).success, true);
  assert.match(errores({ ...validos, dedicatoria: 'a'.repeat(201) }).dedicatoria, /máximo 200/);
});
