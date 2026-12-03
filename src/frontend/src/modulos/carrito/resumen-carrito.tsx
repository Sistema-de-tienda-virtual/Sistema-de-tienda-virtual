import type { ReactNode } from 'react';
import { formatPrice } from '../catalogo/tarjeta-producto';
import type { ResumenCarrito } from './tipos';

export function CartSummary({
  cart,
  titulo = 'Resumen de compra',
  mostrarUnidades = false,
  children,
}: {
  cart: ResumenCarrito;
  titulo?: string;
  mostrarUnidades?: boolean;
  children?: ReactNode;
}) {
  const needsAttention = cart.cantidadTotal > 0 && !cart.puedeConfirmar;
  return (
    <section
      className="cart-summary"
      aria-labelledby="titulo-resumen-carrito"
      aria-live="polite"
    >
      <h2 id="titulo-resumen-carrito">{titulo}</h2>
      <dl>
        {mostrarUnidades && (
          <div>
            <dt>Unidades en el carrito</dt>
            <dd>{cart.cantidadTotal}</dd>
          </div>
        )}
        <div>
          <dt>Subtotal</dt>
          <dd>{formatPrice(cart.subtotal)}</dd>
        </div>
        {cart.descuentoTotal !== '0.00' && (
          <div className="cart-saving">
            <dt>Descuento total</dt>
            <dd>−{formatPrice(cart.descuentoTotal)}</dd>
          </div>
        )}
        <div className="cart-total">
          <dt>Total</dt>
          <dd>{formatPrice(cart.total)}</dd>
        </div>
      </dl>
      {needsAttention && (
        <p className="cart-warning">
          Total estimado. Revisa las líneas marcadas antes de continuar.
        </p>
      )}
      {children}
    </section>
  );
}
