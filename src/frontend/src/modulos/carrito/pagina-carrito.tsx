import { Alerta, Cargando, Confirmacion } from '../../componentes';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  formatPrice,
  ProductAvailability,
  ProductImage,
} from '../catalogo/tarjeta-producto';
import type { CartLine } from './tipos';
import { maxQuantity, parseQuantity } from './tipos';
import { useCart } from './contexto-carrito';
import { CartSummary } from './resumen-carrito';
import './carrito-cliente.css';

function CartItem({
  item,
  onSuccess,
  onClearNotice,
}: {
  item: CartLine;
  onSuccess: (message: string) => void;
  onClearNotice: () => void;
}) {
  const { change, remove, busy, refresh } = useCart();
  const [edit, setEdit] = useState({
    source: item.cantidad,
    value: String(item.cantidad),
  });
  if (edit.source !== item.cantidad) {
    setEdit({ source: item.cantidad, value: String(item.cantidad) });
  }
  const draft =
    edit.source === item.cantidad ? edit.value : String(item.cantidad);
  const [error, setError] = useState('');
  const [operacion, setOperacion] = useState<'cantidad' | 'eliminacion' | null>(
    null,
  );
  const [eliminar, setEliminar] = useState<'borrar' | 'cero' | null>(null);
  const control = useRef<HTMLButtonElement>(null);
  const insufficient = item.disponibilidad === 'STOCK_INSUFICIENTE';
  const unavailable = item.disponibilidad !== 'DISPONIBLE' && !insufficient;
  const unitLimit = item.stockDisponible ?? maxQuantity;

  function restaurarCantidad() {
    setEdit({ source: item.cantidad, value: String(item.cantidad) });
  }

  async function update(value: string) {
    if (busy || unavailable) return;
    onClearNotice();
    setError('');
    const amount = parseQuantity(value, true);
    if (amount === null) {
      setError('Ingresa una cantidad entera entre cero y el máximo permitido.');
      return;
    }
    if (amount === item.cantidad) return;
    if (amount === 0) {
      setEliminar('cero');
      return;
    }
    setOperacion('cantidad');
    try {
      if (await change(item.id, amount)) onSuccess('Cantidad actualizada.');
    } catch (failure) {
      restaurarCantidad();
      setError((failure as Error).message);
    } finally {
      setOperacion(null);
    }
  }

  async function confirmRemoval() {
    if (busy || eliminar === null) return;
    onClearNotice();
    setError('');
    setOperacion('eliminacion');
    try {
      const eliminado =
        eliminar === 'cero' ? await change(item.id, 0) : await remove(item.id);
      if (eliminado) onSuccess('Producto eliminado del carrito.');
    } catch (failure) {
      setEliminar(null);
      restaurarCantidad();
      control.current?.focus();
      setError((failure as Error).message);
    } finally {
      setOperacion(null);
    }
  }

  return (
    <li className="cart-item">
      <ProductImage product={item} compacto />
      <div className="cart-item-info">
        <h2>{item.nombre}</h2>
        <p className="price">
          {item.precioUnitario !== item.precioUnitarioVigente && (
            <del
              aria-label={`Precio base: ${formatPrice(item.precioUnitario)}`}
            >
              {formatPrice(item.precioUnitario)}
            </del>
          )}
          {formatPrice(item.precioUnitarioVigente)} <span>por unidad</span>
        </p>
        {item.promocion && (
          <p className="cart-saving">
            {item.promocion.descripcion} ·{' '}
            {item.promocion.porcentaje.replace('.', ',')} %
          </p>
        )}
        {item.disponibilidad === 'INACTIVO' ? (
          <span className="availability" data-value="INVENTARIO_NO_DISPONIBLE">
            Producto inactivo
          </span>
        ) : item.disponibilidad === 'STOCK_INSUFICIENTE' ? (
          <p className="cart-warning">
            Stock insuficiente. Unidades disponibles: {item.stockDisponible}.
          </p>
        ) : (
          <ProductAvailability value={item.disponibilidad} />
        )}
      </div>
      <div className="cart-item-controls">
        <form
          className="cart-quantity"
          aria-busy={operacion === 'cantidad'}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void update(draft);
          }}
        >
          <button
            type="button"
            disabled={busy || unavailable}
            aria-label={`Disminuir cantidad de ${item.nombre}`}
            onClick={() =>
              void update(String(Math.min(item.cantidad - 1, unitLimit)))
            }
          >
            −
          </button>
          <label>
            <span className="visually-hidden">Cantidad de {item.nombre}</span>
            <input
              type="number"
              value={draft}
              min="0"
              max={unitLimit}
              step="1"
              onChange={(event) =>
                setEdit({ source: item.cantidad, value: event.target.value })
              }
              disabled={busy || unavailable}
            />
          </label>
          <button
            type="button"
            disabled={busy || unavailable || item.cantidad >= unitLimit}
            aria-label={`Aumentar cantidad de ${item.nombre}`}
            onClick={() => void update(String(item.cantidad + 1))}
          >
            +
          </button>
          <button
            type="submit"
            hidden={draft === String(item.cantidad)}
            disabled={busy || unavailable || draft === String(item.cantidad)}
          >
            Guardar
          </button>
        </form>
        <button
          type="button"
          className="remove-item"
          disabled={busy}
          aria-label={`Eliminar ${item.nombre}`}
          ref={control}
          onClick={() => setEliminar('borrar')}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7" />
          </svg>
        </button>
      </div>
      <dl className="line-pricing">
        <div>
          <dt>Subtotal bruto</dt>
          <dd>{formatPrice(item.subtotalBruto)}</dd>
        </div>
        {item.descuento !== '0.00' && (
          <div className="cart-saving">
            <dt>Descuento</dt>
            <dd>−{formatPrice(item.descuento)}</dd>
          </div>
        )}
        <div>
          <dt>Subtotal de la línea</dt>
          <dd>{formatPrice(item.subtotalNeto)}</dd>
        </div>
      </dl>
      {operacion && (
        <p className="cart-feedback" role="status">
          {operacion === 'cantidad'
            ? 'Guardando cantidad…'
            : 'Eliminando producto…'}
        </p>
      )}
      {error && (
        <div className="cart-feedback">
          <Alerta tipo="error">{error}</Alerta>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => {
              setError('');
              void refresh();
            }}
          >
            Actualizar carrito
          </button>
        </div>
      )}
      <div
        className="cart-confirmation"
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || eliminar === null) return;
          const botones =
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
              '[role="dialog"] button:not(:disabled)',
            );
          const primero = botones[0];
          const ultimo = botones[botones.length - 1];
          if (!primero || !ultimo) {
            event.preventDefault();
          } else if (event.shiftKey && event.target === primero) {
            event.preventDefault();
            ultimo.focus();
          } else if (!event.shiftKey && event.target === ultimo) {
            event.preventDefault();
            primero.focus();
          }
        }}
      >
        <Confirmacion
          abierto={eliminar !== null}
          titulo={`¿Eliminar ${item.nombre}?`}
          textoConfirmar="Confirmar eliminación"
          peligro
          ocupado={busy}
          alCancelar={() => {
            if (busy) return;
            if (eliminar === 'cero') restaurarCantidad();
            setEliminar(null);
            control.current?.focus();
          }}
          alConfirmar={() => void confirmRemoval()}
        />
      </div>
    </li>
  );
}

export function CartPage() {
  const { cart, loading, loadError, refresh } = useCart();
  const { search } = useLocation();
  const [notice, setNotice] = useState('');
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (notice === 'Producto eliminado del carrito.') title.current?.focus();
  }, [cart, notice]);

  return (
    <div className="cart-page">
      <nav className="cart-breadcrumb" aria-label="Ubicación">
        <Link to={{ pathname: '/catalogo', search }}>Catálogo</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Carrito</span>
      </nav>
      <div className="cart-heading">
        <h1 ref={title} tabIndex={-1}>
          Carrito de compras
        </h1>
        {cart && (
          <p>
            {cart.items.length}{' '}
            {cart.items.length === 1 ? 'producto' : 'productos'} ·{' '}
            {cart.cantidadTotal}{' '}
            {cart.cantidadTotal === 1 ? 'unidad' : 'unidades'}
          </p>
        )}
      </div>
      {notice && (
        <p role="status" className="cart-feedback">
          {notice}
        </p>
      )}
      {loading && <Cargando texto="Cargando carrito…" />}
      {loadError && (
        <div className="catalog-message">
          <Alerta tipo="error">{loadError}</Alerta>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => void refresh()}
          >
            Reintentar
          </button>
        </div>
      )}
      {cart && (
        <div className="cart-layout">
          <section className="cart-list">
            {cart.items.length === 0 ? (
              <div className="cart-empty">
                <h2>Tu carrito está vacío</h2>
                <p>Explora el catálogo para agregar productos.</p>
              </div>
            ) : (
              <ul className="cart-items" aria-label="Productos en tu carrito">
                {cart.items.map((item) => (
                  <CartItem
                    key={item.id}
                    item={item}
                    onSuccess={setNotice}
                    onClearNotice={() => setNotice('')}
                  />
                ))}
              </ul>
            )}
            <Link
              className="cart-continue back-link"
              to={{ pathname: '/catalogo', search }}
            >
              ← Seguir comprando
            </Link>
          </section>
          <CartSummary cart={cart}>
            {cart.items.length > 0 &&
              (cart.puedeConfirmar ? (
                <Link className="boton boton-primario cart-checkout" to="/checkout">
                  Finalizar pedido
                </Link>
              ) : (
                <p className="cart-checkout-note">
                  Ajusta las líneas marcadas para poder finalizar el pedido.
                </p>
              ))}
          </CartSummary>
        </div>
      )}
    </div>
  );
}
