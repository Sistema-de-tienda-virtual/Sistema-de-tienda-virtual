import { useId, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useSesion } from '../../estado/sesion';
import { Alerta, Cargando, Icono } from '../../componentes';
import { AddToCart } from '../carrito/agregar-producto';
import { maxQuantity, parseQuantity } from '../carrito/tipos';
import type { Label, ProductDetail } from './tipos';
import {
  formatPrice,
  ProductAvailability,
  ProductImage,
} from './tarjeta-producto';
import { useCatalogQuery } from './use-consulta-catalogo';
import { recordarRetornoVisitante } from './retorno-visitante';
import './detalle-visitante.css';
import './detalle-cliente.css';

function VisitorPurchase({ product }: { product: ProductDetail }) {
  const { search } = useLocation();
  const { sesion } = useSesion();
  const quantityId = useId();
  const [quantity, setQuantity] = useState('1');
  const [showError, setShowError] = useState(false);
  const amount = parseQuantity(quantity);
  const returnQuery = new URLSearchParams(search);
  returnQuery.delete('cantidad');
  if (amount !== null && amount > 1)
    returnQuery.set('cantidad', String(amount));
  const query = returnQuery.toString();
  const invalid = showError && amount === null;
  const desde =
    '/producto/' + encodeURIComponent(product.id) + (query ? '?' + query : '');

  return (
    <div className="detalle-v03__purchase">
      <div className="detalle-v03__order">
        <div className="detalle-v03__quantity">
          <label htmlFor={quantityId}>Cantidad</label>
          <div className="detalle-v03__stepper">
            <button
              type="button"
              aria-label="Disminuir cantidad"
              disabled={(amount ?? 1) <= 1}
              onClick={() => setQuantity(String((amount ?? 1) - 1))}
            >
              −
            </button>
            <input
              id={quantityId}
              type="number"
              min={1}
              max={maxQuantity}
              step={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              aria-invalid={invalid}
              aria-describedby={invalid ? quantityId + '-error' : undefined}
            />
            <button
              type="button"
              aria-label="Aumentar cantidad"
              disabled={amount === maxQuantity}
              onClick={() => setQuantity(String((amount ?? 0) + 1))}
            >
              +
            </button>
          </div>
        </div>
        <Link
          className="boton boton-primario agregar-principal"
          to={sesion ? '/seleccionar-rol' : '/ingresar'}
          state={{ desde }}
          onClick={(event) => {
            if (amount === null) {
              event.preventDefault();
              setShowError(true);
              document.getElementById(quantityId)?.focus();
            } else if (
              !event.metaKey &&
              !event.ctrlKey &&
              !event.altKey &&
              !event.shiftKey
            ) {
              recordarRetornoVisitante(desde);
            }
          }}
        >
          <Icono nombre="bolsa" tamano={18} aria-hidden="true" /> Agregar al
          carrito
        </Link>
      </div>
      {invalid && (
        <p
          className="detalle-v03__error"
          id={quantityId + '-error'}
          role="alert"
        >
          Ingresa una cantidad entera entre 1 y{' '}
          {maxQuantity.toLocaleString('es-CO')}.
        </p>
      )}
      <p className="detalle-v03__note">
        Inicia sesión para agregar al carrito. Las existencias se validan al
        agregar.
      </p>
    </div>
  );
}

function ProductBreadcrumb({
  search,
  current,
  category,
}: {
  search: string;
  current: string;
  category?: Label;
}) {
  if (category) {
    const categorySearch = new URLSearchParams(search);
    categorySearch.set('categoria', category.id);
    return (
      <nav className="catalogo-ruta" aria-label="Ubicación">
        <Link
          className="back-link"
          aria-label="Volver al catálogo"
          to={{ pathname: '/catalogo', search }}
        >
          Catálogo
        </Link>
        <span aria-hidden="true">›</span>
        <Link to={{ pathname: '/catalogo', search: categorySearch.toString() }}>
          {category.nombre}
        </Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{current}</span>
      </nav>
    );
  }
  return (
    <nav className="catalogo-ruta" aria-label="Ubicación">
      <Link to="/">Inicio</Link>
      <span aria-hidden="true">/</span>
      <Link className="back-link" to={{ pathname: '/catalogo', search }}>
        Volver al catálogo
      </Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}

function ProductContent({
  id,
  cliente,
  search,
  initialQuantity,
}: {
  id: string;
  cliente: boolean;
  search: string;
  initialQuantity: number;
}) {
  const { sesion, rolActivo } = useSesion();
  const { result, retry } = useCatalogQuery<ProductDetail>(
    `/productos/${encodeURIComponent(id)}`,
  );
  const breadcrumb = (
    <ProductBreadcrumb
      search={search}
      category={
        cliente && result.status === 'success'
          ? result.data.categoria
          : undefined
      }
      current={
        result.status === 'success'
          ? result.data.nombre
          : 'Detalle del producto'
      }
    />
  );
  if (result.status === 'loading')
    return (
      <>
        {breadcrumb}
        <Cargando texto="Cargando producto…" />
      </>
    );
  if (result.status === 'not-found')
    return (
      <>
        {breadcrumb}
        <h1>Producto no encontrado</h1>
      </>
    );
  if (result.status !== 'success') {
    return (
      <>
        {breadcrumb}
        <div className="catalog-message">
          <Alerta tipo="error">No se pudo cargar el producto.</Alerta>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={retry}
          >
            Reintentar
          </button>
        </div>
      </>
    );
  }

  const product = result.data;
  return (
    <>
      {breadcrumb}
      <article className="product-detail">
        {cliente ? (
          <div className="detalle-c03__gallery">
            <ProductImage product={product} />
          </div>
        ) : (
          <div className="detalle-v03__gallery">
            <ProductImage product={product} />
          </div>
        )}
        <div className="product-info">
          {!cliente && (
            <span className="category-label">{product.categoria.nombre}</span>
          )}
          <h1>{product.nombre}</h1>
          <p className="price detail-price">
            {formatPrice(product.precio)}
            {cliente && ' COP'}
          </p>
          <p className="description">{product.descripcion}</p>
          {product.ocasiones.length > 0 && (
            <div className="occasion-section">
              <h2>Ocasiones</h2>
              <ul>
                {product.ocasiones.map((occasion) => (
                  <li key={occasion.id}>{occasion.nombre}</li>
                ))}
              </ul>
            </div>
          )}
          {product.disponibilidad === 'DISPONIBLE' &&
            (cliente ? (
              <p className="detalle-c03__availability">
                <strong>Disponibilidad:</strong>{' '}
                <ProductAvailability value={product.disponibilidad} />
              </p>
            ) : (
              <ProductAvailability value={product.disponibilidad} />
            ))}
          {(!sesion || !rolActivo) &&
          product.disponibilidad === 'DISPONIBLE' ? (
            <VisitorPurchase product={product} />
          ) : (
            <AddToCart
              product={product}
              initialQuantity={initialQuantity}
              searchOverride={search}
            />
          )}
        </div>
      </article>
    </>
  );
}

export function ProductPage() {
  const { id } = useParams();
  const { sesion, rolActivo } = useSesion();
  const { search } = useLocation();
  const cliente = Boolean(sesion && rolActivo === 'CLIENTE');
  const filters = new URLSearchParams(search);
  const initialQuantity = parseQuantity(filters.get('cantidad') ?? '') ?? 1;
  filters.delete('cantidad');
  const catalogSearch = filters.toString();
  return (
    <div
      className={
        cliente
          ? 'detalle-catalogo detalle-c03'
          : 'detalle-catalogo detalle-v03'
      }
    >
      {id && (
        <ProductContent
          key={id}
          id={id}
          cliente={cliente}
          search={catalogSearch}
          initialQuantity={initialQuantity}
        />
      )}
    </div>
  );
}
