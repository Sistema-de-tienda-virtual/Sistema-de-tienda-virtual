import { useState } from 'react';
import { Campo, Icono } from '../../componentes';
import { useSesion } from '../../estado/sesion';
import './carrito.css';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Product } from '../catalogo/tipos';
import { idConfirmacionSesion } from './confirmacion-agregado';
import { useCart, CarritoDeSesion } from './contexto-carrito';
import { maxQuantity, parseQuantity } from './tipos';

function AgregarConSesion({
  product,
  search,
  initialQuantity,
}: {
  product: Product;
  search: string;
  initialQuantity: number;
}) {
  const { add, busy, loading, cart } = useCart();
  const [quantity, setQuantity] = useState(String(initialQuantity));
  const [error, setError] = useState('');
  const { sesion } = useSesion();
  const navegar = useNavigate();
  return (
    <>
      <form
        className="add-to-cart"
        aria-busy={busy}
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy || loading) return;
          setError('');
          const amount = parseQuantity(quantity);
          if (amount === null) {
            setError('Ingresa una cantidad entera mayor que cero.');
            return;
          }
          try {
            const carrito = await add(product.id, amount);
            if (!carrito) return;
            const {
              items,
              cantidadTotal,
              subtotal,
              descuentoTotal,
              total,
              puedeConfirmar,
            } = carrito;
            const linea = items.find((item) => item.productoId === product.id);
            const sesionId = idConfirmacionSesion(sesion?.token);
            if (!linea || !sesionId) return;
            navegar(
              { pathname: '/carrito/producto-agregado', search },
              {
                state: {
                  sesionId,
                  linea: {
                    productoId: linea.productoId,
                    nombre: linea.nombre,
                    imagenUrl: linea.imagenUrl,
                    precioUnitarioVigente: linea.precioUnitarioVigente,
                    cantidad: linea.cantidad,
                  },
                  cantidadAgregada: amount,
                  carrito: {
                    cantidadTotal,
                    subtotal,
                    descuentoTotal,
                    total,
                    puedeConfirmar,
                  },
                },
              },
            );
          } catch (failure) {
            setError((failure as Error).message);
          }
        }}
      >
        <div className="agregar-cantidad">
          <button
            type="button"
            aria-label="Disminuir cantidad"
            className="agregar-paso"
            disabled={busy || (parseQuantity(quantity) ?? 1) <= 1}
            onClick={() =>
              setQuantity((value) =>
                String(Math.max(1, (parseQuantity(value) ?? 1) - 1)),
              )
            }
          >
            −
          </button>
          <Campo
            etiqueta="Cantidad"
            type="number"
            min="1"
            max={maxQuantity}
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            disabled={busy}
          />
          <button
            type="button"
            aria-label="Aumentar cantidad"
            className="agregar-paso"
            disabled={busy || (parseQuantity(quantity) ?? 1) >= maxQuantity}
            onClick={() =>
              setQuantity((value) =>
                String(Math.min(maxQuantity, (parseQuantity(value) ?? 1) + 1)),
              )
            }
          >
            +
          </button>
        </div>
        <button
          type="submit"
          className="boton boton-primario agregar-principal"
          disabled={busy || loading}
        >
          <Icono nombre="bolsa" tamano={18} aria-hidden="true" />{' '}
          {busy ? 'Agregando al carrito…' : 'Agregar al carrito'}
        </button>
        {cart && (
          <Link to={{ pathname: '/carrito', search }}>
            Carrito ({cart.cantidadTotal})
          </Link>
        )}
        {error && (
          <div className="cart-feedback" role="alert">
            <p>{error}</p>
            <Link to={{ pathname: '/carrito', search }}>Consultar carrito</Link>
          </div>
        )}
      </form>
      {busy && (
        <p className="detalle-c03__processing" role="status">
          Procesando la incorporación al carrito…
        </p>
      )}
    </>
  );
}

export function AddToCart({
  product,
  initialQuantity = 1,
  searchOverride,
}: {
  product: Product;
  initialQuantity?: number;
  searchOverride?: string;
}) {
  const { sesion, rolActivo } = useSesion();
  const { pathname, search } = useLocation();
  if (product.disponibilidad !== 'DISPONIBLE') {
    return (
      <button
        className="boton boton-primario agregar-principal"
        type="button"
        disabled
      >
        {product.disponibilidad === 'AGOTADO' ? 'Agotado' : 'No disponible'}
      </button>
    );
  }
  if (!sesion || !rolActivo) {
    return (
      <Link
        className="boton boton-primario agregar-principal"
        to={sesion ? '/seleccionar-rol' : '/ingresar'}
        state={{ desde: pathname + search }}
      >
        <Icono nombre="bolsa" tamano={18} aria-hidden="true" /> Agregar al
        carrito
      </Link>
    );
  }
  if (rolActivo !== 'CLIENTE') return null;
  return (
    <CarritoDeSesion>
      <AgregarConSesion
        product={product}
        search={searchOverride ?? search}
        initialQuantity={initialQuantity}
      />
    </CarritoDeSesion>
  );
}
