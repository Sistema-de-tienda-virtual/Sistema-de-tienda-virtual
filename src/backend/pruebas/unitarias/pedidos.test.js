import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ahoraLocal, disponibilidadFranja, esFechaValida } from '../../src/modulos/pedidos/franjas.js';
import { consultaFranjas, filtrosPedidos } from '../../src/modulos/pedidos/esquemas.js';
import { codigoPedido, interpretarBusqueda } from '../../src/modulos/pedidos/formato.js';

const ahora = { fecha: '2026-12-02', hora: '11:30:00' };
const franja = (extra = {}) => ({ horaInicio: '14:00:00', cupoMaximo: 8, ocupados: 3, ...extra });

test('ahoraLocal da la fecha y la hora con ceros a la izquierda', () => {
  assert.deepEqual(ahoraLocal(new Date(2026, 0, 5, 7, 4, 9)), { fecha: '2026-01-05', hora: '07:04:09' });
});

test('esFechaValida rechaza formatos raros y días que no existen', () => {
  assert.equal(esFechaValida('2026-12-24'), true);
  assert.equal(esFechaValida('2028-02-29'), true);
  assert.equal(esFechaValida('2026-02-30'), false);
  assert.equal(esFechaValida('2026-13-01'), false);
  assert.equal(esFechaValida('24/12/2026'), false);
  assert.equal(esFechaValida(''), false);
});

test('HU-024 CA-1: una franja con cupo está disponible y dice cuántos quedan', () => {
  assert.deepEqual(disponibilidadFranja(franja(), '2026-12-05', ahora), { disponibles: 5, disponible: true, motivo: null });
});

test('HU-024 CA-3 / RN-24: una franja llena queda "Sin cupo"', () => {
  assert.deepEqual(disponibilidadFranja(franja({ ocupados: 8 }), '2026-12-05', ahora), { disponibles: 0, disponible: false, motivo: 'SIN_CUPO' });
  // Si bajaron el cupo y quedaron más pedidos que cupo, no se muestran disponibles negativos.
  assert.equal(disponibilidadFranja(franja({ cupoMaximo: 2, ocupados: 5 }), '2026-12-05', ahora).disponibles, 0);
});

test('RN-G1: hoy no se ofrece una franja que ya empezó', () => {
  assert.equal(disponibilidadFranja(franja({ horaInicio: '10:00:00' }), ahora.fecha, ahora).motivo, 'HORA_PASADA');
  assert.equal(disponibilidadFranja(franja({ horaInicio: '11:30:00' }), ahora.fecha, ahora).motivo, 'HORA_PASADA');
  assert.equal(disponibilidadFranja(franja({ horaInicio: '14:00:00' }), ahora.fecha, ahora).disponible, true);
  // Otro día la misma hora sí sirve.
  assert.equal(disponibilidadFranja(franja({ horaInicio: '10:00:00' }), '2026-12-03', ahora).disponible, true);
});

test('HU-024 CA-2: la consulta de franjas exige una fecha válida y no pasada', () => {
  const hoy = ahoraLocal().fecha;
  assert.equal(consultaFranjas.safeParse({ fecha: hoy }).success, true);
  const mensaje = (fecha) => consultaFranjas.safeParse({ fecha }).error?.issues.map((i) => i.message);
  assert.deepEqual(mensaje(undefined), ['La fecha de entrega es obligatoria.']);
  assert.deepEqual(mensaje(''), ['La fecha de entrega es obligatoria.']);
  assert.deepEqual(mensaje('2026-02-30'), ['La fecha de entrega no es válida.']);
  assert.deepEqual(mensaje('2000-01-01'), ['La fecha de entrega no puede ser anterior a hoy.']);
});

test('codigoPedido muestra el número con prefijo AR y cuatro cifras', () => {
  assert.equal(codigoPedido(7), 'AR-0007');
  assert.equal(codigoPedido(1052), 'AR-1052');
  assert.equal(codigoPedido(123456), 'AR-123456');
});

test('HU-032: la búsqueda reconoce el código del pedido o busca por nombre', () => {
  for (const texto of ['AR-1052', 'ar1052', '#1052', ' 1052 ']) assert.equal(interpretarBusqueda(texto).id, 1052, texto);
  assert.deepEqual(interpretarBusqueda('Ana María'), { id: null, patron: '%Ana María%' });
  assert.equal(interpretarBusqueda('AR-10x').id, null);
});

test('HU-032 CA-2 y CA-3: los filtros aceptan estados del ciclo y fechas pasadas', () => {
  assert.deepEqual(filtrosPedidos.parse({ estado: 'EN_PREPARACION', fecha: '2026-01-15' }), { estado: 'EN_PREPARACION', fecha: '2026-01-15' });
  assert.deepEqual(filtrosPedidos.parse({}), {});
  assert.equal(filtrosPedidos.safeParse({ estado: 'PERDIDO' }).success, false);
  assert.equal(filtrosPedidos.safeParse({ fecha: '2026-02-30' }).success, false);
});
