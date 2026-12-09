import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Availability, Product } from './tipos';

const money = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const moneyWithCents = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(price: string) {
  const [whole, fraction] = price.split('.');
  if (!whole) return '';
  const units = BigInt(whole);
  if (!fraction || fraction === '00') return money.format(units);
  return moneyWithCents
    .formatToParts(units)
    .map((part) => (part.type === 'fraction' ? fraction : part.value))
    .join('');
}

const labels: Record<Availability, string> = {
  DISPONIBLE: 'Disponible',
  AGOTADO: 'Agotado',
  INVENTARIO_NO_DISPONIBLE: 'No disponible',
};

export function ProductAvailability({ value }: { value: Availability }) {
  return (
    <span className="availability" data-value={value}>
      {labels[value]}
    </span>
  );
}

export function ProductImage({
  product,
  compacto = false,
}: {
  product: Pick<Product, 'imagenUrl' | 'nombre'>;
  compacto?: boolean;
}) {
  const placeholder = product.imagenUrl === '/imagenes/producto-sin-imagen.png';
  if (placeholder && compacto) {
    return (
      <div
        className="product-image product-image--placeholder-compact"
        role="img"
        aria-label="Imagen de producto no disponible"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="15.5" cy="8.5" r="1.5" />
          <path d="m5 17 5-5 3 3 2-2 4 4" />
        </svg>
        <span>Sin foto</span>
      </div>
    );
  }
  return (
    <img
      className="product-image"
      src={product.imagenUrl}
      alt={placeholder ? 'Imagen de producto no disponible' : product.nombre}
      width={720}
      height={540}
    />
  );
}

export function ProductCard({
  product,
  search,
  action,
}: {
  product: Product;
  search: string;
  action?: ReactNode;
}) {
  return (
    <li className={`product-card${action ? ' product-card-with-action' : ''}`}>
      <Link
        to={{ pathname: `/producto/${product.id}`, search }}
        className="product-card-link"
      >
        <ProductImage product={product} />
        <div className="card-body">
          <span className="category-label">{product.categoria.nombre}</span>
          <h2>{product.nombre}</h2>
          <div className="card-meta">
            <span className="price">{formatPrice(product.precio)}</span>
            <ProductAvailability value={product.disponibilidad} />
          </div>
        </div>
      </Link>
      {action && <div className="product-card-action">{action}</div>}
    </li>
  );
}
