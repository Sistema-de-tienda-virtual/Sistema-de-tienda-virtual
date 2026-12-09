import { Link } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { dashboardService } from '../services/employee.service'
import { useSesion } from '../estado/sesion'
import '../pages/pages.css'

function dateTime(value: string) {
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
}

export function EmployeeDashboard() {
  const { usuario } = useSesion()
  const state = useAsync(() => dashboardService.employee(), [])
  const data = state.data
  return <section className="page employee-dashboard"><header className="page-heading"><div>
    <span className="page-eyebrow">GESTIÓN OPERATIVA</span><h1>{usuario ? `¡Hola, ${usuario.nombre}!` : 'Resumen del personal'}</h1><p>Actividad de la tienda y entregas asignadas a la sesión activa.</p>
  </div></header>
    {state.loading && !data && <Notice>Consultando actividad real…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo cargar el resumen">{state.error.message} <Link to="/ingresar">Iniciar sesión</Link></Notice>}
    {data && <>
      <div className="stats-grid">
        <article className="dashboard-stat"><span className="dashboard-stat__label">Confirmados · por preparar en tienda</span><strong>{data.pedidosPorPrepararEnTienda}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Pedidos en preparación en tienda</span><strong>{data.pedidosEnPreparacionEnTienda}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Entregas asignadas en camino</span><strong>{data.entregasEnCamino}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Entregas realizadas hoy</span><strong>{data.entregadasHoy}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Productos con stock bajo</span><strong>{data.productosStockBajo}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Mermas registradas hoy por tu usuario</span><strong>{data.mermasHoy}</strong></article>
      </div>

      <article className="content-card"><h2>Existencias a revisar</h2>
        {data.inventarioBajo.length === 0 ? <EmptyState title="Sin alertas de stock bajo" description="No hay productos positivos por debajo del umbral mínimo." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Producto</th><th>Existencias</th><th>Umbral mínimo</th><th></th></tr></thead><tbody>
            {data.inventarioBajo.map(item => <tr key={item.idProducto}><td>{item.nombre} · #{item.idProducto}</td><td>{item.stockActual}</td><td>{item.umbralStockMinimo ?? '—'}</td><td><Link to={`/empleado/producto/${item.idProducto}`}>Ver detalle</Link></td></tr>)}
          </tbody></table></div>}
      </article>

      <article className="content-card"><h2>Entregas asignadas</h2>
        {data.entregasAsignadas.length === 0 ? <EmptyState title="No hay entregas asignadas" description="No se encontraron pedidos en camino o entregados para esta sesión." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Pedido</th><th>Destinatario</th><th>Fecha de entrega</th><th>Franja</th><th>Estado</th></tr></thead><tbody>
            {data.entregasAsignadas.map(order => <tr key={order.idPedido}><td>#{order.idPedido}</td><td>{order.destinatario}</td><td>{order.fechaEntrega}</td><td>{order.franja}</td><td>{order.estado.replaceAll('_', ' ')}</td></tr>)}
          </tbody></table></div>}
      </article>

      <article className="content-card"><h2>Tu actividad reciente</h2>
        {data.actividadReciente.length === 0 ? <EmptyState title="Sin actividad reciente" description="No hay movimientos asociados a esta cuenta." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Fecha</th><th>Producto</th><th>Movimiento</th><th>Cantidad</th></tr></thead><tbody>
            {data.actividadReciente.map(item => <tr key={item.idMovimiento}><td>{dateTime(item.fecha)}</td><td>{item.producto} · #{item.idProducto}</td><td>{item.tipo}</td><td>{item.cantidad}</td></tr>)}
          </tbody></table></div>}
      </article>

      <Notice>Los conteos de preparación y alertas son del negocio. El modelo no asigna personal para preparar pedidos; las entregas sí se limitan a las asignadas a tu usuario.</Notice>
    </>}
    <article className="content-card quick-actions"><h2>Accesos</h2><Link to="/empleado/movimientos" className="quick-action">Consultar existencias y movimientos</Link><Link to="/empleado/merma" className="quick-action">Registrar merma</Link></article>
  </section>
}
