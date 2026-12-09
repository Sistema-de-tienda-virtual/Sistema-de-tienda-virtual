import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { reportsService } from '../services/reports.service'
import type { DateRange } from '../types/reports'
import { formatCurrency } from '../utils/format'

export function SalesReport() {
  const [searchParams, setSearchParams] = useSearchParams()
  const paramFrom = searchParams.get('desde') ?? ''
  const paramTo = searchParams.get('hasta') ?? ''
  const validPeriod = Boolean(paramFrom && paramTo && paramFrom <= paramTo)
  const applied = useMemo<DateRange | null>(
    () => validPeriod ? { from: paramFrom, to: paramTo } : null,
    [paramFrom, paramTo, validPeriod],
  )
  const [from, setFrom] = useState(paramFrom)
  const [to, setTo] = useState(paramTo)
  const [refresh, setRefresh] = useState(0)
  const state = useAsync(async () => {
    if (!applied) return null
    const [sales, ordersByStatus] = await Promise.all([
      reportsService.sales(applied), reportsService.ordersByStatus(applied),
    ])
    return { sales, ordersByStatus }
  }, [applied, refresh])

  useEffect(() => {
    setFrom(paramFrom)
    setTo(paramTo)
  }, [paramFrom, paramTo])

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (from && to && from <= to) setSearchParams({ desde: from, hasta: to })
  }

  function clear() {
    setFrom('')
    setTo('')
    setSearchParams({})
  }

  const data = state.data
  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">ANÁLISIS DEL NEGOCIO</span><h1>Reporte de ventas</h1><p>Solo contabiliza pedidos entregados (RN-48).</p>
  </div></header>
    <article className="content-card"><form className="app-form report-filters" onSubmit={submit}>
      <label>Desde<input type="date" required value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
      <label>Hasta<input type="date" required value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
      <button className="app-button" type="submit" disabled={!from || !to || from > to || state.loading}>Consultar periodo</button>
      <button className="secondary-button" type="button" onClick={clear} disabled={!from && !to && !applied}>Limpiar filtros</button>
    </form></article>
    {state.loading && applied && <Notice>Consultando ventas entregadas…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo consultar el reporte">{state.error.message}<button className="inventory-retry" type="button" onClick={() => setRefresh(value => value + 1)}>Reintentar</button></Notice>}
    {data && <>
      <div className="stats-grid"><article className="dashboard-stat"><span className="dashboard-stat__label">Total vendido</span><strong>{formatCurrency(data.sales.totalVendido)}</strong></article>
        <article className="dashboard-stat"><span className="dashboard-stat__label">Pedidos entregados</span><strong>{data.sales.cantidadPedidos}</strong></article></div>
      {data.sales.cantidadPedidos === 0 && <EmptyState title="Consulta sin resultados" description="No hubo pedidos entregados en el periodo seleccionado." hint="Cambia las fechas o limpia los filtros para empezar otra consulta." />}
      <article className="content-card"><h2>Ventas por semana</h2>
        {data.sales.ventasPorSemana.length === 0 ? <p>No hay semanas con ventas entregadas en este periodo.</p> :
          <div className="table-wrapper"><table className="table"><thead><tr><th>Semana desde</th><th>Pedidos entregados</th><th>Total vendido</th></tr></thead><tbody>
            {data.sales.ventasPorSemana.map(week => <tr key={week.semanaInicio}><td>{week.semanaInicio}</td><td>{week.cantidadPedidos}</td><td>{formatCurrency(week.totalVendido)}</td></tr>)}
          </tbody></table></div>}
      </article>
      <article className="content-card"><h2>Pedidos por estado</h2><p>Conteo operativo por fecha de creación; no forma parte de las ventas entregadas del periodo.</p>
        {data.ordersByStatus.length === 0 ? <p>No se crearon pedidos en el periodo.</p> : <ul>{data.ordersByStatus.map(row => <li key={row.estado}>{row.estado.replaceAll('_',' ')}: {row.cantidad}</li>)}</ul>}
      </article>
      <p><Link to={`/admin/reportes/productos-mas-vendidos?desde=${encodeURIComponent(applied!.from)}&hasta=${encodeURIComponent(applied!.to)}`}>Consultar productos más vendidos</Link></p>
    </>}
  </section>
}


