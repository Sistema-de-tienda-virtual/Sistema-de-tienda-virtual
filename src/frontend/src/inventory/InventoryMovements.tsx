import { useParams } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { inventoryService } from '../services/inventory.service'

const dateTime = (value: string) => new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))

export function InventoryMovements() {
  const { productId = '' } = useParams()
  const state = useAsync(() => inventoryService.movements(productId), [productId])
  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">INVENTARIO / MOVIMIENTOS</span><h1>Historial de movimientos</h1><p>Producto #{productId}</p>
  </div></header>
  {state.loading && !state.data && <Notice>Cargando movimientos…</Notice>}
  {state.error && <Notice tone="danger" title="No se pudieron cargar los movimientos">{state.error.message}</Notice>}
  {state.data && <article className="content-card"><h2>Movimientos registrados</h2>
    {state.data.items.length === 0 ? <EmptyState title="Sin movimientos" description="Este producto todavía no tiene movimientos registrados." /> :
      <div className="table-wrapper"><table className="table"><thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Cantidad</th><th>Responsable (ID)</th></tr></thead>
        <tbody>{state.data.items.map(m => <tr key={m.idMovimiento}><td>{dateTime(m.fecha)}</td><td>{m.tipo}</td><td>{m.motivo ?? (m.idPedido ? `Pedido #${m.idPedido}` : '—')}</td><td>{m.cantidad}</td><td>{m.idUsuario}</td></tr>)}</tbody>
      </table></div>}
  </article>}
  </section>
}
