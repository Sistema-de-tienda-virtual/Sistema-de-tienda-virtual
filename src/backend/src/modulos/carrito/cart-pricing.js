import { ErrorApi } from '../../comun/errores.js';

const centsPerPeso = 100n;
const percentageScale = 10000n;

function invalidPricing() {
  return new ErrorApi(
    500,
    'IMPORTE_INVALIDO',
    'No se pudo calcular el importe del carrito.',
  );
}

function scaledDecimal(value, integerDigits) {
  if (typeof value !== 'string' || !/^\d+\.\d{2}$/.test(value))
    throw invalidPricing();
  const [whole, fraction] = value.split('.');
  if (whole.length > integerDigits) throw invalidPricing();
  return BigInt(whole) * centsPerPeso + BigInt(fraction);
}

function decimal(value) {
  const whole = value / centsPerPeso;
  const fraction = String(value % centsPerPeso).padStart(2, '0');
  return `${whole}.${fraction}`;
}

export function calculateCartPricing(lines) {
  let subtotal = 0n;
  let descuentoTotal = 0n;
  let cantidadTotal = 0;

  const items = lines.map((line) => {
    if (
      !Number.isSafeInteger(line.cantidad) ||
      line.cantidad < 1 ||
      line.cantidad > 2147483647
    ) {
      throw invalidPricing();
    }
    const base = scaledDecimal(line.precioUnitario, 10);
    if (base === 0n) throw invalidPricing();
    let percentage = 0n;
    let promocion = null;
    if (line.promocionId != null) {
      percentage = scaledDecimal(line.promocionPorcentaje, 3);
      if (percentage === 0n || percentage > percentageScale)
        throw invalidPricing();
      promocion = {
        id: line.promocionId,
        descripcion: line.promocionDescripcion,
        porcentaje: decimal(percentage),
      };
    }

    const units = BigInt(line.cantidad);
    const current =
      (base * (percentageScale - percentage) + percentageScale / 2n) /
      percentageScale;
    const gross = base * units;
    const net = current * units;
    const discount = gross - net;
    subtotal += gross;
    descuentoTotal += discount;
    cantidadTotal += line.cantidad;
    if (!Number.isSafeInteger(cantidadTotal)) throw invalidPricing();

    return {
      ...line,
      precioUnitario: decimal(base),
      precioUnitarioVigente: decimal(current),
      promocion,
      subtotalBruto: decimal(gross),
      descuento: decimal(discount),
      subtotalNeto: decimal(net),
    };
  });

  return {
    items,
    cantidadTotal,
    subtotal: decimal(subtotal),
    descuentoTotal: decimal(descuentoTotal),
    total: decimal(subtotal - descuentoTotal),
  };
}
