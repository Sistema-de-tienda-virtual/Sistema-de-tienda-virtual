import { ErrorApi } from '../../comun/errores.js';
import { disponibilidad as productAvailability } from '../catalogo/servicio.js';
import { calculateCartPricing } from './cart-pricing.js';
import { conOperacionesCarrito } from './repositorio.js';

export { adquirirBloqueoCarrito, liberarBloqueoCarrito } from './repositorio.js';

function snapshot({ items: priced, ...totals }) {
  const items = priced.map(
    ({
      id,
      productoId,
      nombre,
      precioUnitario,
      cantidad,
      estado,
      stockActual,
      imagenUrl,
      precioUnitarioVigente,
      promocion,
      subtotalBruto,
      descuento,
      subtotalNeto,
    }) => ({
      id,
      productoId,
      nombre,
      precioUnitario,
      precioUnitarioVigente,
      promocion,
      subtotalBruto,
      descuento,
      subtotalNeto,
      cantidad,
      stockDisponible: stockActual,
      imagenUrl: imagenUrl ?? '/imagenes/producto-sin-imagen.png',
      disponibilidad:
        estado !== 'ACTIVO'
          ? 'INACTIVO'
          : stockActual > 0 && stockActual < cantidad
            ? 'STOCK_INSUFICIENTE'
            : productAvailability(stockActual),
    }),
  );
  return {
    items,
    ...totals,
    puedeConfirmar:
      items.length > 0 &&
      items.every((item) => item.disponibilidad === 'DISPONIBLE'),
  };
}

export function leerParaCheckout(conexion, idUsuario) {
  return conOperacionesCarrito(conexion, idUsuario, async (cart) => {
    const rows = await cart.read();
    if (rows.length === 0) {
      throw new ErrorApi(409, 'CARRITO_VACIO', 'El carrito está vacío.');
    }
    const pricing = calculateCartPricing(rows);
    for (const row of rows) validateStock(row, row.cantidad);
    // El cálculo en centavos solo produce precios netos no negativos.
    if (pricing.items.some((item) => item.precioUnitarioVigente === '0.00')) {
      throw new ErrorApi(
        409,
        'PRECIO_NETO_INVALIDO',
        'Hay un producto con precio unitario neto de cero. Revisa el carrito antes de confirmar.',
      );
    }
    return snapshot(pricing);
  });
}

export async function vaciar(conexion, idUsuario) {
  await conOperacionesCarrito(conexion, idUsuario, (cart) => cart.clear());
}

function validateStock(product, quantity) {
  if (!product || product.estado !== 'ACTIVO') {
    throw new ErrorApi(404, 'NO_ENCONTRADO', 'Producto no encontrado.');
  }
  if (product.stockActual === null) {
    throw new ErrorApi(
      409,
      'INVENTARIO_NO_DISPONIBLE',
      'El inventario del producto no está disponible.',
    );
  }
  if (quantity > product.stockActual) {
    const stock = product.stockActual;
    throw new ErrorApi(
      409,
      'STOCK_INSUFICIENTE',
      stock === 0
        ? 'El producto está agotado.'
        : stock === 1
          ? 'Solo hay 1 unidad disponible.'
          : `Solo hay ${stock} unidades disponibles.`,
    );
  }
}

export function createCartService(repository) {
  function mutate(userId, write) {
    return repository.transaction(userId, async (cart) => {
      await write(cart);
      return snapshot(calculateCartPricing(await cart.read()));
    });
  }

  function change(userId, lineId, quantity) {
    return mutate(userId, async (cart) => {
      const line = await cart.findOwnLine(lineId);
      if (!line)
        throw new ErrorApi(
          404,
          'NO_ENCONTRADO',
          'La línea del carrito no existe.',
        );
      if (quantity === 0) {
        await cart.deleteLine(line.cartId, lineId);
      } else {
        validateStock(line, quantity);
        await cart.updateLine(line.cartId, lineId, quantity);
      }
    });
  }

  return {
    async get(userId) {
      return snapshot(calculateCartPricing(await repository.read(userId)));
    },
    add(userId, { productoId, cantidad }) {
      return mutate(userId, async (cart) => {
        const product = await cart.findProduct(productoId);
        validateStock(product, cantidad);

        let currentCart = await cart.findCart();
        if (!currentCart) {
          await cart.createCart();
          currentCart = await cart.findCart();
        }
        const line = await cart.findProductLine(currentCart.id, productoId);
        if (line) {
          const combined = line.cantidad + cantidad;
          validateStock(product, combined);
          await cart.updateLine(currentCart.id, line.id, combined);
        } else {
          await cart.insertLine(currentCart.id, productoId, cantidad);
        }
      });
    },
    change,
    remove: (userId, lineId) => change(userId, lineId, 0),
  };
}
