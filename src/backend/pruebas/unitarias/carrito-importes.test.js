import assert from 'node:assert/strict';
import { it } from 'node:test';
import { calculateCartPricing } from '../../src/modulos/carrito/cart-pricing.js';
import { createCartService } from '../../src/modulos/carrito/servicio.js';
import { commercialDate } from '../../src/modulos/carrito/commercial-date.js';

const rose = {
  id: '1',
  productoId: '1',
  nombre: 'Rosa',
  precioUnitario: '8000.00',
  cantidad: 3,
  estado: 'ACTIVO',
  stockActual: 97,
};
const ramo = {
  ...rose,
  id: '2',
  productoId: '2',
  nombre: 'Ramo',
  precioUnitario: '65000.00',
  cantidad: 1,
};
const promotion = {
  promocionId: '1',
  promocionDescripcion: 'Bienvenida',
  promocionPorcentaje: '10.00',
};

it('devuelve importes decimales en cero para el carrito vacío', () => {
  assert.deepEqual(calculateCartPricing([]), {
    items: [],
    cantidadTotal: 0,
    subtotal: '0.00',
    descuentoTotal: '0.00',
    total: '0.00',
  });
});

it('calcula la cantidad y subtotal de un producto sin promoción', () => {
  const result = calculateCartPricing([rose]);
  assert.partialDeepStrictEqual(result, {
    cantidadTotal: 3,
    subtotal: '24000.00',
    descuentoTotal: '0.00',
    total: '24000.00',
  });
  assert.partialDeepStrictEqual(result.items[0], {
    precioUnitarioVigente: '8000.00',
    promocion: null,
    subtotalBruto: '24000.00',
    descuento: '0.00',
    subtotalNeto: '24000.00',
  });
});

it('calcula los brutos, descuentos y netos de múltiples productos', () => {
  const result = calculateCartPricing([
    { ...rose, ...promotion },
    { ...ramo, ...promotion },
  ]);
  assert.partialDeepStrictEqual(result, {
    cantidadTotal: 4,
    subtotal: '89000.00',
    descuentoTotal: '8900.00',
    total: '80100.00',
  });
  assert.deepEqual(
    result.items.map(
      ({ precioUnitarioVigente, subtotalBruto, descuento, subtotalNeto }) => [
        precioUnitarioVigente,
        subtotalBruto,
        descuento,
        subtotalNeto,
      ],
    ),
    [
      ['7200.00', '24000.00', '2400.00', '21600.00'],
      ['58500.00', '65000.00', '6500.00', '58500.00'],
    ],
  );
});

it('redondea el neto unitario al centavo superior en un empate antes de multiplicar', () => {
  const result = calculateCartPricing([
    {
      ...rose,
      ...promotion,
      precioUnitario: '0.05',
      cantidad: 2,
      promocionPorcentaje: '50.00',
    },
  ]);
  assert.partialDeepStrictEqual(result.items[0], {
    precioUnitarioVigente: '0.03',
    subtotalBruto: '0.10',
    descuento: '0.04',
    subtotalNeto: '0.06',
  });
  assert.equal(result.total, '0.06');
});

it('preserva el centavo con un importe acumulado que supera Number.MAX_SAFE_INTEGER', () => {
  const result = calculateCartPricing([
    { ...rose, precioUnitario: '9999999999.99', cantidad: 2147483647 },
  ]);
  assert.equal(result.total, '21474836469978525163.53');
});

it('permite 100% y el descuento nunca supera el bruto', () => {
  const result = calculateCartPricing([
    { ...rose, ...promotion, promocionPorcentaje: '100.00' },
  ]);
  assert.partialDeepStrictEqual(result, {
    subtotal: '24000.00',
    descuentoTotal: '24000.00',
    total: '0.00',
  });
});

for (const changes of [
  { precioUnitario: '-1.00' },
  { precioUnitario: '0.00' },
  { precioUnitario: '1.001' },
  { precioUnitario: 1.1 },
  { precioUnitario: '10000000000.00' },
  { cantidad: 0 },
  { cantidad: 2147483648 },
  { cantidad: 1.2 },
  { ...promotion, promocionPorcentaje: '100.01' },
  { ...promotion, promocionPorcentaje: '0.00' },
])
  it(
    'rechaza información comercial fuera del dominio ' +
      JSON.stringify(changes),
    () => {
      assert.throws(() => calculateCartPricing([{ ...rose, ...changes }]), {
        message: 'No se pudo calcular el importe del carrito.',
        codigo: 'IMPORTE_INVALIDO',
      });
    },
  );

it('interpreta el comienzo del día comercial en Bogotá, incluso con otra fecha UTC', () => {
  assert.equal(commercialDate(new Date('2026-12-02T04:59:59Z')), '2026-12-01');
  assert.equal(commercialDate(new Date('2026-12-02T05:00:00Z')), '2026-12-02');
});

it('vuelve a leer precios, conserva líneas y marca el carrito cuando cambia el stock', async () => {
  let rows = [rose];
  const service = createCartService({ read: async () => rows });
  assert.partialDeepStrictEqual(await service.get('2'), {
    total: '24000.00',
    puedeConfirmar: true,
  });
  rows = [
    { ...rose, precioUnitario: '8100.08', stockActual: 2 },
    { ...ramo, id: '2', estado: 'INACTIVO' },
    { ...ramo, id: '3', stockActual: 0 },
    { ...ramo, id: '4', stockActual: null },
  ];
  const result = await service.get('2');
  assert.deepEqual(
    result.items.map(({ disponibilidad }) => disponibilidad),
    ['STOCK_INSUFICIENTE', 'INACTIVO', 'AGOTADO', 'INVENTARIO_NO_DISPONIBLE'],
  );
  assert.partialDeepStrictEqual(result.items[0], {
    stockDisponible: 2,
    precioUnitario: '8100.08',
    subtotalNeto: '24300.24',
  });
  assert.partialDeepStrictEqual(result, {
    cantidadTotal: 6,
    total: '219300.24',
    puedeConfirmar: false,
  });
});
