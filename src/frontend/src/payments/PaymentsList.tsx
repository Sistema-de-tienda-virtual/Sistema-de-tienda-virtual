import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { paymentsService } from '../services/payments.service'
import type { DateRange } from '../types/reports'
import { formatCurrency } from '../utils/format'
import { PaymentStatusBadge } from './PaymentStatusBadge'

function localToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function PaymentsList() {
  const today = localToday()
  const initial = { from: `${today.slice(0, 4)}-01-01`, to: today }
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [applied, setApplied] = useState<DateRange>(initial)
  const state = useAsync(() => paymentsService.summary(applied), [applied])
  const data = state.data

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (from && to && from <= to) setApplied({ from, to })
  }

  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">GESTIÓN FINANCIERA</span><h1>Pagos</h1><p>Consulta los resultados persistidos del servicio de pago simulado.</p>
  </div></header>
    <article className="content-card"><form className="app-form report-filters" onSubmit={submit}>
      <label>Desde<input type="date" required value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
      <label>Hasta<input type="date" required value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
      <button className="app-button" type="submit" disabled={!from || !to || from > to || state.loading}>Consultar</button>
    </form></article>
    {state.loading && !data && <Notice>Consultando pagos registrados…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo consultar el resumen">{state.error.message} <Link to="/ingresar">Iniciar sesión</Link></Notice>}
    {data && <>
      <div className="stats-grid payments-stats">
        <article className="dashboard-stat"><span className="dashboard-stat__label">Transacciones registradas</span><strong>{data.total}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Aprobadas</span><strong>{data.aprobados}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Pendientes</span><strong>{data.pendientes}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Rechazadas</span><strong>{data.rechazados}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Monto aprobado</span><strong>{formatCurrency(data.montoAprobado)}</strong></article>
      </div>
      <article className="content-card"><div className="section-heading"><div><h2>Transacciones recientes</h2><p>Resultados guardados en MySQL para el periodo.</p></div><Link to="/admin/pagos/historial">Abrir historial</Link></div>
        {data.recientes.length === 0 ? <EmptyState title="Sin transacciones en este periodo" description="No hay pagos registrados para las fechas seleccionadas." /> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>ID de pago</th><th>Pedido</th><th>Fecha</th><th>Método</th><th>Monto</th><th>Resultado</th></tr></thead><tbody>
            {data.recientes.map(payment => <tr key={payment.idPago}><td><Link to={`/admin/pagos/${payment.idPago}`}>#{payment.idPago}</Link></td><td>#{payment.idPedido}</td><td>{new Intl.DateTimeFormat('es-CO',{dateStyle:'short',timeStyle:'short'}).format(new Date(payment.fechaHora))}</td><td>{payment.metodo}</td><td>{formatCurrency(payment.monto)}</td><td><PaymentStatusBadge status={payment.estado} /></td></tr>)}
          </tbody></table></div>}
      </article>
    </>}
  </section>
}
