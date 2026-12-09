import { Link, useParams } from 'react-router'
import { Notice } from '../components/ui/Notice'
import { useLocation } from 'react-router'
import { useAsync } from '../hooks/useAsync'
import { inventoryService } from '../services/inventory.service'

export function InventoryProductDetail() {
  const { productId = '' } = useParams()
  const base = useLocation().pathname.startsWith('/empleado') ? '/empleado' : '/admin/inventario'
  const state = useAsync(() => inventoryService.get(productId), [productId])
  const product = state.data
  const stockStatus = !product ? '' : product.stockActual === 0 ? 'Agotado' : product.umbralStockMinimo !== null && product.stockActual <= product.umbralStockMinimo ? 'Stock bajo' : 'Disponible'
  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">INVENTARIO / PRODUCTO</span><h1>Detalle del producto</h1><p>{product?.nombre ?? `Producto #${productId}`}</p>
  </div><Link to={base} className="secondary-button">Volver al inventario</Link></header>
    {state.loading && !product && <Notice>Cargando información del producto…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo consultar el producto">{state.error.message}</Notice>}
    {product && <article className="content-card">
      <div className="product-placeholder" aria-label="Imagen de producto no disponible">Sin imagen registrada</div>
      <div className="detail-card__header"><div><span className="page-eyebrow">{product.categoria} · ID {product.idProducto}</span><h2>{product.nombre}</h2></div>
        <span className={product.stockActual === 0 ? 'status-chip status-chip--rejected' : product.umbralStockMinimo !== null && product.stockActual <= product.umbralStockMinimo ? 'status-chip status-chip--warning' : 'status-chip'}>{stockStatus}</span>
      </div>
      <p>{product.descripcion || 'Sin descripción registrada.'}</p>
      <dl className="result-grid">
        <div><dt>Existencias disponibles</dt><dd>{product.stockActual}</dd></div>
        <div><dt>Umbral mínimo</dt><dd>{product.umbralStockMinimo ?? 'No configurado'}</dd></div>
        <div><dt>Precio</dt><dd>{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(product.precio)}</dd></div>
        <div><dt>Estado del producto</dt><dd>{product.estadoProducto === 'ACTIVO' ? 'Activo' : 'Inactivo'}</dd></div>
        <div><dt>Fecha de ingreso</dt><dd>{product.fechaIngreso ?? 'Sin dato'}</dd></div>
        <div><dt>Vida útil estimada</dt><dd>{product.vidaUtilEstimadaDias === null ? 'Sin dato' : `${product.vidaUtilEstimadaDias} días`}</dd></div>
      </dl>
      <p><Link to={`${base}/movimientos/${productId}`}>Consultar movimientos</Link></p>
    </article>}
  </section>
}
