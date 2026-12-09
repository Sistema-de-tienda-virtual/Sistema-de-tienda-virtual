import type { Availability } from '../catalogo/tipos';

export type CartLine = {
  id: string;
  productoId: string;
  nombre: string;
  precioUnitario: string;
  precioUnitarioVigente: string;
  subtotalBruto: string;
  descuento: string;
  subtotalNeto: string;
  promocion: { id: string; descripcion: string; porcentaje: string } | null;
  cantidad: number;
  imagenUrl: string;
  disponibilidad: Availability | 'INACTIVO' | 'STOCK_INSUFICIENTE';
  stockDisponible: number | null;
};

export type Cart = {
  items: CartLine[];
  cantidadTotal: number;
  subtotal: string;
  descuentoTotal: string;
  total: string;
  puedeConfirmar: boolean;
};

export type ResumenCarrito = Omit<Cart, 'items'>;

export const maxQuantity = 2147483647;

export function parseQuantity(value: string, permiteCero = false) {
  if (permiteCero && value === '0') return 0;
  const number = Number(value);
  return /^[1-9][0-9]{0,9}$/.test(value) && number <= maxQuantity
    ? number
    : null;
}
