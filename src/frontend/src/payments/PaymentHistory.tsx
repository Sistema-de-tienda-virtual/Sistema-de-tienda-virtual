import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { Pagination } from '../components/ui/Pagination'
import { useAsync } from '../hooks/useAsync'
import { paymentsService } from '../services/payments.service'
import type { PaymentStatus } from '../types/payments'
import { formatCurrency } from '../utils/format'
import { PaymentStatusBadge } from './PaymentStatusBadge'

interface Filters { query: string; status: PaymentStatus | ''; from: string; to: string }
const EMPTY_FILTERS: Filters = { query: '', status: '', from: '', to: '' }

export function PaymentHistory() {
  const [page, setPage] = useState(0)
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS)
  const [active, setActive] = useState<Filters>(EMPTY_FILTERS)
  const [refresh, setRefresh] = useState(0)
  const pageState = useAsync(() => paymentsService.list(page, 20, active.query || undefined,
    active.status || undefined, active.from && active.to ? { from: active.from, to: active.to } : undefined),
    [page, active, refresh])
  const data = pageState.data
  const validQuery = !draft.query || /^\d+$/.test(draft.query)
  const validDates = Boolean(draft.from === draft.to || (!draft.from && !draft.to) || (draft.from && draft.to && draft.from <= draft.to))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (validQuery && validDates) { setPage(0); setActive({ ...draft, query: draft.query.trim() }) }
  }
  function clear() { setDraft(EMPTY_FILTERS); setActive(EMPTY_FILTERS); setPage(0) }

  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">PAGOS / HISTORIAL</span><h1>Historial de transacciones</h1><p>Filtra pagos guardados por ID de pago/pedido, estado y fechas.</p>
  </div><Link to="/admin/pagos" className="secondary-button">Volver al resumen</Link></header>
    <article className="content-card"><form className="app-form report-filters" onSubmit={submit}>
      <label>Buscar por ID de pago o pedido<input type="search" inputMode="numeric" pattern="[0-9]*" value={draft.query} onChange={event => setDraft(value => ({ ...value, query: event.target.value }))} placeholder="Ej. 12" /></label>
      <label>Resultado<select value={draft.status} onChange={event => setDraft(value => ({ ...value, status: event.target.value as Filters['status'] }))}><option value="">Todos los resultados</option><option value="PENDIENTE">Pendiente</option><option value="APROBADO">Aprobado</option><option value="RECHAZADO">Rechazado</option></select></label>
      <label>Desde<input type="date" value={draft.from} max={draft.to || undefined} onChange={event => setDraft(value => ({ ...value, from: event.target.value }))} /></label>
      <label>Hasta<input type="date" value={draft.to} min={draft.from || undefined} onChange={event => setDraft(value => ({ ...value, to: event.target.value }))} /></label>
      <button className="app-button" type="submit" disabled={!validQuery || !validDates || pageState.loading}>Filtrar</button>
      <button className="secondary-button" type="button" onClick={clear} disabled={pageState.loading || (!active.query && !active.status && !active.from && !active.to && !draft.query && !draft.status && !draft.from && !draft.to)}>Limpiar filtros</button>
    </form></article>
    {pageState.loading && !data && <Notice>Consultando historial…</Notice>}
    {pageState.error && <Notice tone="danger" title="No se pudo cargar el historial">{pageState.error.message} <Link to="/ingresar">Iniciar sesión</Link><button className="inventory-retry" type="button" onClick={() => setRefresh(value => value + 1)}>Reintentar</button></Notice>}
    {data && <article className="content-card">
      {data.totalElementos === 0 ? <EmptyState title="Sin transacciones coincidentes" description="No hay pagos registrados que cumplan los filtros seleccionados." hint="Cambia los criterios o limpia los filtros." /> :
        <div className="table-wrapper"><table className="table"><thead><tr><th>ID de pago</th><th>Pedido</th><th>Fecha</th><th>Método</th><th>Monto</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody>
          {data.items.map(payment => <tr key={payment.idPago}><td>#{payment.idPago}</td><td>#{payment.idPedido}</td><td>{new Intl.DateTimeFormat('es-CO',{dateStyle:'short',timeStyle:'short'}).format(new Date(payment.fechaHora))}</td><td>{payment.metodo}</td><td>{formatCurrency(payment.monto)}</td><td><PaymentStatusBadge status={payment.estado} /></td><td><Link to={`/admin/pagos/${payment.idPago}`}>Consultar</Link></td></tr>)}
        </tbody></table></div>}
      <div className="inventory-pagination"><span>Mostrando {data.items.length} de {data.totalElementos} transacciones</span><Pagination page={page + 1} pageCount={Math.max(1, data.totalPaginas)} onChange={next => setPage(next - 1)} /></div>
      <Notice>El modelo actual no almacena una referencia externa; la consulta usa el ID persistido del pago o el pedido.</Notice>
    </article>}
  </section>
}
