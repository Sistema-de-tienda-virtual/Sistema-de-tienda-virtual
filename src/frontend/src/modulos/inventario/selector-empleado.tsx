import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';
import { Notice } from '../../components/ui/Notice';
import { useAsync } from '../../hooks/useAsync';
import { inventoryService } from '../../services/inventory.service';

export function EmployeeInventorySelector({ mode }: { mode: 'movimientos' | 'merma' }) {
  const state = useAsync(() => inventoryService.list(0, 100), []);
  const waste = mode === 'merma';
  return <section className="page">
    <header className="page-heading"><div><span className="page-eyebrow">INVENTARIO / PERSONAL</span>
      <h1>{waste ? 'Seleccionar producto para registrar merma' : 'Movimientos de inventario'}</h1>
      <p>{waste ? 'Elige el producto afectado para continuar.' : 'Elige un producto para consultar su historial.'}</p>
    </div></header>
    {state.loading && !state.data && <Notice>Cargando productos…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo consultar el inventario">{state.error.message}</Notice>}
    {state.data && (state.data.items.length === 0
      ? <EmptyState title="No hay productos disponibles" description="El inventario no tiene productos para mostrar." />
      : <article className="content-card"><div className="table-wrapper"><table className="table">
        <thead><tr><th>Producto</th><th>Existencias</th><th>Umbral mínimo</th><th>Acción</th></tr></thead>
        <tbody>{state.data.items.map((product) => <tr key={product.idProducto}>
          <td>{product.nombre} · #{product.idProducto}</td><td>{product.stockActual}</td>
          <td>{product.umbralStockMinimo ?? '—'}</td>
          <td><Link to={waste ? `/empleado/merma/${product.idProducto}` : `/empleado/movimientos/${product.idProducto}`}>
            {waste ? 'Registrar merma' : 'Consultar movimientos'}
          </Link></td>
        </tr>)}</tbody>
      </table></div></article>)}
  </section>;
}
