import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icono } from '../../componentes';
import { useSesion } from '../../estado/sesion';
import { formatPrice, ProductImage } from '../catalogo/tarjeta-producto';
import { CartSummary } from './resumen-carrito';
import { useOptionalCart } from './contexto-carrito';
import type { ResumenCarrito, CartLine } from './tipos';
import './carrito.css';
import './confirmacion-agregado.css';

type LineaConfirmada = Pick<
  CartLine,
  'productoId' | 'nombre' | 'imagenUrl' | 'precioUnitarioVigente' | 'cantidad'
>;

type Confirmacion = {
  sesionId: string;
  linea: LineaConfirmada;
  cantidadAgregada: number;
  carrito: ResumenCarrito;
};

function confirmaEstado(
  value: unknown,
  sesionId: string,
): value is Confirmacion {
  if (!value || typeof value !== 'object') return false;
  const {
    linea,
    carrito,
    cantidadAgregada,
    sesionId: origen,
  } = value as Partial<Confirmacion>;
  const enteroPositivo = (valor: unknown): valor is number =>
    typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0;
  const importe = (valor: unknown) =>
    typeof valor === 'string' && /^\d+\.\d{2}$/.test(valor);
  return (
    origen === sesionId &&
    !!linea &&
    typeof linea.productoId === 'string' &&
    /^[1-9]\d*$/.test(linea.productoId) &&
    typeof linea.nombre === 'string' &&
    linea.nombre.trim().length > 0 &&
    typeof linea.imagenUrl === 'string' &&
    importe(linea.precioUnitarioVigente) &&
    enteroPositivo(cantidadAgregada) &&
    enteroPositivo(linea.cantidad) &&
    linea.cantidad >= cantidadAgregada &&
    !!carrito &&
    enteroPositivo(carrito.cantidadTotal) &&
    carrito.cantidadTotal >= linea.cantidad &&
    typeof carrito.puedeConfirmar === 'boolean' &&
    importe(carrito.subtotal) &&
    importe(carrito.descuentoTotal) &&
    importe(carrito.total)
  );
}

// El jti identifica esta sesión para la vista. La autorización sigue en la ruta y el servidor.
export function idConfirmacionSesion(token: string | undefined): string | null {
  try {
    const contenido = token?.split('.')[1];
    if (!contenido) return null;
    const { jti, exp } = JSON.parse(
      atob(contenido.replace(/-/g, '+').replace(/_/g, '/')),
    );
    return typeof jti === 'string' &&
      jti.length > 0 &&
      typeof exp === 'number' &&
      exp > Date.now() / 1000
      ? jti
      : null;
  } catch {
    return null;
  }
}

function importeAgregado(precio: string, cantidad: number) {
  const centavos = BigInt(precio.replace('.', '')) * BigInt(cantidad);
  return formatPrice(
    `${centavos / 100n}.${(centavos % 100n).toString().padStart(2, '0')}`,
  );
}

export function ConfirmacionAgregado() {
  const { sesion } = useSesion();
  const { state, search } = useLocation();
  const titulo = useRef<HTMLHeadingElement>(null);
  const estadoCarrito = useOptionalCart();
  const vigente = idConfirmacionSesion(sesion?.token);
  const confirmacion = vigente && confirmaEstado(state, vigente) ? state : null;
  const hayConfirmacion = Boolean(confirmacion);
  useEffect(() => {
    titulo.current?.focus();
  }, [hayConfirmacion]);
  const catalogo = { pathname: '/catalogo', search };
  const carrito = { pathname: '/carrito', search };

  if (!confirmacion) {
    return (
      <section className="tarjeta confirmacion-sin-datos">
        <h1 ref={titulo} tabIndex={-1}>
          Confirmación no disponible
        </h1>
        <p>
          Esta visita no tiene una incorporación confirmada. Consulta tu carrito
          para revisar los productos guardados.
        </p>
        <Link className="boton boton-primario" to={carrito}>
          Ver carrito
        </Link>
        <Link className="boton boton-secundario" to={catalogo}>
          Continuar comprando
        </Link>
      </section>
    );
  }

  const { linea, cantidadAgregada } = confirmacion;
  const carritoVigente = estadoCarrito?.cart;
  const resumen = carritoVigente ?? confirmacion.carrito;
  return (
    <div className="confirmacion-agregado">
      <section className="tarjeta confirmacion-producto">
        <div className="confirmacion-titulo">
          <span className="confirmacion-exito" aria-hidden="true">
            <Icono nombre="check" tamano={28} />
          </span>
          <h1 ref={titulo} tabIndex={-1}>
            ¡Producto agregado al carrito!
          </h1>
        </div>
        <p>
          Tu selección quedó guardada. Puedes revisar el carrito o seguir
          comprando.
        </p>
        <article className="confirmacion-linea">
          <ProductImage product={linea} compacto />
          <div>
            <h2>{linea.nombre}</h2>
            <p className="price">
              {formatPrice(linea.precioUnitarioVigente)} por unidad
            </p>
            <p>Cantidad agregada: {cantidadAgregada}</p>
            <p>Cantidad total en esta línea: {linea.cantidad}</p>
          </div>
          <div className="confirmacion-importe">
            <p>Importe de las unidades agregadas</p>
            <strong>
              {importeAgregado(linea.precioUnitarioVigente, cantidadAgregada)}
            </strong>
          </div>
        </article>
        <Link
          className="back-link"
          to={{ pathname: '/producto/' + linea.productoId, search }}
        >
          Volver al producto
        </Link>
      </section>
      <aside className="confirmacion-resumen">
        <CartSummary
          cart={resumen}
          titulo="Resumen del carrito"
          mostrarUnidades
        >
          {!carritoVigente && (
            <p className="confirmacion-importe-historico">
              Importes al momento de agregar.
            </p>
          )}
          <Link className="boton boton-primario" to={carrito}>
            Ver carrito
          </Link>
          <Link className="boton boton-secundario" to={catalogo}>
            Continuar comprando
          </Link>
        </CartSummary>
      </aside>
    </div>
  );
}
