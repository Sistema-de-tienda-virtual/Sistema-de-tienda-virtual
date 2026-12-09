import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ahoraLocal, disponibilidadFranja, esFechaValida } from '../../src/modulos/pedidos/franjas.js';
import { consultaFranjas, filtrosPedidos } from '../../src/modulos/pedidos/esquemas.js';
import { codigoPedido, interpretarBusqueda } from '../../src/modulos/pedidos/formato.js';
import { motivoRechazoAsignacion, motivoRechazoTransicion } from '../../src/modulos/pedidos/estados.js';
import { asignarRepartidor, cambiarEstado, crearFranja, editarFranja, editarZona } from '../../src/modulos/pedidos/esquemas.js';

const primerMensaje = (esquema, datos) => esquema.safeParse(datos).error.issues[0].message;

test('AD70: la franja normaliza las horas y exige fin después de inicio y cupo >= 1', () => {
  assert.deepEqual(crearFranja.parse({ horaInicio: '8:00', horaFin: '10:00', cupoMaximo: '5' }), {
    horaInicio: '08:00:00',
    horaFin: '10:00:00',
    cupoMaximo: 5,
  });
  assert.equal(primerMensaje(crearFranja, { horaInicio: '10:00', horaFin: '09:00', cupoMaximo: 5 }), 'La hora de fin debe ser posterior a la de inicio.');
  assert.equal(primerMensaje(crearFranja, { horaInicio: '25:00', horaFin: '26:00', cupoMaximo: 5 }), 'Usa el formato HH:MM.');
  assert.equal(primerMensaje(crearFranja, { horaInicio: '08:00', horaFin: '10:00', cupoMaximo: 0 }), 'El cupo debe ser al menos 1.');
  assert.equal(primerMensaje(editarFranja, { horaInicio: '08:00', horaFin: '10:00', cupoMaximo: 3 }), 'El estado es obligatorio.');
});

test('AD70: la zona exige nombre y un estado válido', () => {
  assert.deepEqual(editarZona.parse({ nombre: '  Zona Oriente ', estado: 'INACTIVA' }), { nombre: 'Zona Oriente', estado: 'INACTIVA' });
  assert.equal(primerMensaje(editarZona, { nombre: '  ', estado: 'ACTIVA' }), 'El nombre es obligatorio.');
  assert.equal(primerMensaje(editarZona, { nombre: 'Norte', estado: 'BORRADA' }), 'Estado no válido.');
});

test('HU-034: el repartidor se asigna o se cambia solo En preparación', () => {
  assert.equal(motivoRechazoAsignacion('EN_PREPARACION'), null);
  assert.equal(motivoRechazoAsignacion('CONFIRMADO'), 'El pedido debe estar en preparación antes de asignar repartidor.');
  for (const estado of ['EN_CAMINO', 'ENTREGADO', 'CANCELADO']) {
    assert.match(motivoRechazoAsignacion(estado), /No se puede cambiar el repartidor/, estado);
  }
});

test('HU-034: el cuerpo exige un id de repartidor', () => {
  assert.deepEqual(asignarRepartidor.parse({ idRepartidor: '7' }), { idRepartidor: 7 });
  for (const cuerpo of [{}, { idRepartidor: 0 }, { idRepartidor: 'x' }]) {
    assert.equal(asignarRepartidor.safeParse(cuerpo).error.issues[0].message, 'Selecciona un repartidor.', JSON.stringify(cuerpo));
  }
});

const conRepartidor = { tieneRepartidor: true };
const sinRepartidor = { tieneRepartidor: false };

test('RN-29 / HU-033 CA-1: el pedido avanza un paso a la vez por el ciclo', () => {
  assert.equal(motivoRechazoTransicion('CONFIRMADO', 'EN_PREPARACION', sinRepartidor), null);
  assert.equal(motivoRechazoTransicion('EN_PREPARACION', 'EN_CAMINO', conRepartidor), null);
  assert.equal(motivoRechazoTransicion('EN_CAMINO', 'ENTREGADO', conRepartidor), null);
});

test('HU-033 CA-2 / AD16: no se salta ni se devuelve en el ciclo', () => {
  assert.match(motivoRechazoTransicion('CONFIRMADO', 'ENTREGADO', conRepartidor), /solo avanza a «En preparación»/);
  assert.match(motivoRechazoTransicion('EN_CAMINO', 'EN_PREPARACION', conRepartidor), /solo avanza a «Entregado»/);
  assert.match(motivoRechazoTransicion('ENTREGADO', 'EN_PREPARACION', conRepartidor), /ya no cambia de estado/);
  assert.match(motivoRechazoTransicion('CONFIRMADO', 'CONFIRMADO', conRepartidor), /ya está en estado «Confirmado»/);
});

test('HU-033 CA-3 y CA-4: solo se cancela desde Confirmado o En preparación', () => {
  assert.equal(motivoRechazoTransicion('CONFIRMADO', 'CANCELADO', sinRepartidor), null);
  assert.equal(motivoRechazoTransicion('EN_PREPARACION', 'CANCELADO', conRepartidor), null);
  assert.match(motivoRechazoTransicion('EN_CAMINO', 'CANCELADO', conRepartidor), /ya salió a reparto/);
  assert.match(motivoRechazoTransicion('ENTREGADO', 'CANCELADO', conRepartidor), /ya no cambia de estado/);
  assert.match(motivoRechazoTransicion('CANCELADO', 'CONFIRMADO', conRepartidor), /ya no cambia de estado/);
});

test('HU-036 CA-4: En camino puede quedar No entregado, que se reprograma o se cancela', () => {
  assert.equal(motivoRechazoTransicion('EN_CAMINO', 'NO_ENTREGADO', conRepartidor), null);
  assert.equal(motivoRechazoTransicion('NO_ENTREGADO', 'EN_PREPARACION', conRepartidor), null);
  assert.equal(motivoRechazoTransicion('NO_ENTREGADO', 'CANCELADO', conRepartidor), null);
  assert.match(motivoRechazoTransicion('NO_ENTREGADO', 'ENTREGADO', conRepartidor), /solo avanza a «En preparación»/);
  assert.match(motivoRechazoTransicion('EN_PREPARACION', 'NO_ENTREGADO', conRepartidor), /solo avanza a «En camino»/);
});

test('HU-033 CA-3 y HU-036 CA-4: cancelar o no entregar exige el motivo', () => {
  const error = (cuerpo) => cambiarEstado.safeParse(cuerpo).error.issues[0];
  assert.deepEqual(
    [error({ estado: 'CANCELADO' }).path[0], error({ estado: 'CANCELADO' }).message],
    ['motivo', 'Escribe el motivo.'],
  );
  assert.equal(error({ estado: 'NO_ENTREGADO', motivo: '   ' }).message, 'Escribe el motivo.');
  assert.deepEqual(cambiarEstado.parse({ estado: 'CANCELADO', motivo: ' Sin flores ' }), { estado: 'CANCELADO', motivo: 'Sin flores' });
  assert.deepEqual(cambiarEstado.parse({ estado: 'EN_CAMINO' }), { estado: 'EN_CAMINO', motivo: null });
});

test('AD15: no sale a reparto sin repartidor asignado', () => {
  assert.match(motivoRechazoTransicion('EN_PREPARACION', 'EN_CAMINO', sinRepartidor), /Asigna un repartidor/);
});

test('el cuerpo del cambio de estado exige un estado del ciclo', () => {
  assert.equal(cambiarEstado.safeParse({ estado: 'EN_CAMINO' }).success, true);
  assert.deepEqual(cambiarEstado.safeParse({}).error.issues.map((i) => i.message), ['El estado es obligatorio.']);
  assert.deepEqual(cambiarEstado.safeParse({ estado: 'PERDIDO' }).error.issues.map((i) => i.message), ['Estado no válido.']);
});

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
