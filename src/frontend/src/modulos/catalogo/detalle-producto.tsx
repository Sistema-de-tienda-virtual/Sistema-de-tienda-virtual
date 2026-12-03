import { Link, useLocation, useParams } from 'react-router-dom';
import { useSesion } from '../../estado/sesion';
import { Alerta, Cargando } from '../../componentes';
import type { Label, ProductDetail } from './tipos';
import {
  formatPrice,
  ProductAvailability,
  ProductImage,
} from './tarjeta-producto';
import { useCatalogQuery } from './use-consulta-catalogo';
import './detalle-visitante.css';
import './detalle-cliente.css';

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
}: {
  id: string;
  cliente: boolean;
  search: string;
}) {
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
          {cliente ? (
            <p className="detalle-c03__availability">
              <strong>Disponibilidad:</strong>{' '}
              <ProductAvailability value={product.disponibilidad} />
            </p>
          ) : (
            <ProductAvailability value={product.disponibilidad} />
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
        />
      )}
    </div>
  );
}
