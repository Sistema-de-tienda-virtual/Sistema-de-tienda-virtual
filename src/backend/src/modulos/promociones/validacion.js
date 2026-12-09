import { errores } from '../../comun/errores.js';

function idValido(valor) {
  if (typeof valor === 'number' && !Number.isSafeInteger(valor)) return false;
  return (
    (typeof valor === 'string' || typeof valor === 'number') &&
    /^[1-9]\d{0,19}(?![\s\S])/.test(String(valor)) &&
    BigInt(valor) <= 18446744073709551615n
  );
}

export function validarId(valor) {
  if (!idValido(valor)) throw errores.solicitudInvalida('El identificador de la promoción no es válido.');
  return String(valor);
}

function fechaValida(valor) {
  if (typeof valor !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(valor + 'T00:00:00Z');
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function normalizarPorcentaje(valor) {
  if (typeof valor !== 'string' && typeof valor !== 'number') return null;
  const partes = /^(\d{1,3})(?:\.(\d{1,2}))?(?![\s\S])/.exec(String(valor));
  if (!partes) return null;
  const entero = Number(partes[1]);
  const decimales = (partes[2] ?? '').padEnd(2, '0');
  const centesimas = entero * 100 + Number(decimales);
  return centesimas > 0 && centesimas < 10000 ? entero + '.' + decimales : null;
}

export function validarPromocion(datos) {
  const { nombre, porcentaje, inicio, fin, productos } = datos ?? {};
  const detalles = [];
  const agregar = (campo, mensaje) => detalles.push({ campo, mensaje });
  const descuento = normalizarPorcentaje(porcentaje);
  const ids = Array.isArray(productos) && productos.every(idValido) ? productos.map(String) : [];
  if (typeof nombre !== 'string' || !nombre.trim() || [...nombre.trim()].length > 255) {
    agregar('nombre', 'Escribe un nombre de 1 a 255 caracteres.');
  }
  if (!descuento) agregar('porcentaje', 'Ingresa un porcentaje mayor que 0 y menor que 100 con máximo dos decimales');
  if (!fechaValida(inicio)) agregar('inicio', 'Ingresa una fecha de inicio válida.');
  if (!fechaValida(fin)) agregar('fin', 'Ingresa una fecha de fin válida.');
  else if (fechaValida(inicio) && fin < inicio) agregar('fin', 'La fecha de fin debe ser igual o posterior al inicio.');
  if (!ids.length || new Set(ids).size !== ids.length) {
    agregar('productos', 'Selecciona uno o más productos distintos.');
  }
  if (detalles.length) throw errores.validacion(detalles);
  return { nombre: nombre.trim(), porcentaje: descuento, inicio, fin, productos: ids };
}
