import { Link } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { dashboardService } from '../services/employee.service'
import { useSesion } from '../estado/sesion'
import { formatCurrency } from '../utils/format'
import './pages.css'

const dateTime = (value: string) => new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'short', timeStyle: 'short',
}).format(new Date(value))

export function Dashboard() {
  const { usuario } = useSesion()
  const state = useAsync(() => dashboardService.admin(), [])
  const data = state.data
  const status = data?.pedidosPorEstado ?? {}
  return <section className="page">
    <header className="page-heading"><div><span className="page-eyebrow">RESUMEN GENERAL</span><h1>{usuario ? `¡Hola, ${usuario.nombre}!` : 'Aroma de Rosas'}</h1><p>Consulta ventas, pedidos recientes y existencias de la floristería.</p></div></header>
    {state.loading && !data && <Notice>Consultando indicadores reales…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo cargar el resumen">{state.error.message} <Link to="/ingresar">Iniciar sesión</Link></Notice>}
    {data && <>
      <div className="stats-grid">
        <article className="dashboard-stat"><span className="dashboard-stat__label">Ventas entregadas hoy</span><strong>{formatCurrency(data.ventasEntregadasHoy)}</strong><small>{data.pedidosEntregadosHoy} pedidos</small></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Confirmados · por preparar</span><strong>{status.CONFIRMADO ?? 0}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">En camino</span><strong>{status.EN_CAMINO ?? 0}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Productos con stock bajo</span><strong>{data.productosStockBajo}</strong></article>
      </div>
      <p className="inventory-data-note" role="status">Pedidos en el sistema: {data.cantidadPedidos} · En preparación: {status.EN_PREPARACION ?? 0} · Entregados: {status.ENTREGADO ?? 0} · Cancelados: {status.CANCELADO ?? 0}</p>

      <article className="content-card"><div className="section-heading"><div><h2>Pedidos recientes</h2><p>Pedidos persistidos, ordenados por fecha de creación</p></div></div>
        {data.pedidosRecientes.length === 0 ? <EmptyState title="Sin pedidos recientes" description="No hay pedidos registrados." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Pedido</th><th>Destinatario</th><th>Entrega</th><th>Franja</th><th>Estado</th></tr></thead><tbody>
            {data.pedidosRecientes.map(order => <tr key={order.idPedido}><td>#{order.idPedido}</td><td>{order.destinatario}</td><td>{order.fechaEntrega ?? 'Sin fecha'}</td><td>{order.franja}</td><td>{order.estado.replaceAll('_', ' ')}</td></tr>)}
          </tbody></table></div>}
      </article>

      <article className="content-card"><div className="section-heading"><div><h2>Productos con stock bajo</h2><p>Existencias por debajo del umbral mínimo registrado</p></div></div>
        {data.inventarioBajo.length === 0 ? <EmptyState title="Sin alertas de stock bajo" description="No hay productos positivos bajo su umbral mínimo." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Producto</th><th>Existencias</th><th>Umbral</th><th></th></tr></thead><tbody>
            {data.inventarioBajo.map(item => <tr key={item.idProducto}><td>{item.nombre} · #{item.idProducto}</td><td>{item.stockActual}</td><td>{item.umbralStockMinimo ?? '—'}</td><td><Link to={`/admin/inventario/producto/${item.idProducto}`}>Ver inventario</Link></td></tr>)}
          </tbody></table></div>}
      </article>

      <article className="content-card"><div className="section-heading"><div><h2>Actividad reciente de inventario</h2><p>Movimientos persistidos en el sistema</p></div></div>
        {data.actividadReciente.length === 0 ? <EmptyState title="Sin actividad reciente" description="No hay movimientos de inventario registrados." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Fecha</th><th>Producto</th><th>Movimiento</th><th>Unidades</th><th>Responsable</th></tr></thead><tbody>
            {data.actividadReciente.map(item => <tr key={item.idMovimiento}><td>{dateTime(item.fecha)}</td><td>{item.producto} · #{item.idProducto}</td><td>{item.tipo}</td><td>{item.cantidad}</td><td>{item.responsable}</td></tr>)}
          </tbody></table></div>}
      </article>
    </>}
    <article className="content-card quick-actions"><h2>Accesos disponibles</h2>
      <Link to="/admin/inventario" className="quick-action">Consultar inventario</Link><Link to="/admin/pagos" className="quick-action">Consultar pagos</Link>
      <Link to="/admin/reportes" className="quick-action">Ver reportes</Link><Link to="/empleado" className="quick-action">Panel de empleados</Link>
    </article>
  </section>
}
