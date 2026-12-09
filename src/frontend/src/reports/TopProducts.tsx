import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { reportsService } from '../services/reports.service'
import { formatCurrency } from '../utils/format'

export function TopProducts() {
  const [searchParams, setSearchParams] = useSearchParams()
  const fromParam = searchParams.get('desde') ?? ''
  const toParam = searchParams.get('hasta') ?? ''
  const [from, setFrom] = useState(fromParam)
  const [to, setTo] = useState(toParam)
  const validRange = Boolean(fromParam && toParam && fromParam <= toParam)
  const state = useAsync(() => validRange ? reportsService.topProducts({ from: fromParam, to: toParam }) : Promise.resolve(null), [fromParam, toParam, validRange])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (from && to && from <= to) setSearchParams({ desde: from, hasta: to })
  }

  const products = state.data
  return <section className="page"><header className="page-heading"><div>
    <span className="page-eyebrow">ANÁLISIS COMERCIAL</span><h1>Productos más vendidos</h1><p>Unidades y valor sumados solo en pedidos entregados.</p>
  </div><Link to={validRange ? `/admin/reportes?desde=${encodeURIComponent(fromParam)}&hasta=${encodeURIComponent(toParam)}` : '/admin/reportes'} className="secondary-button">Volver a reportes</Link></header>
    <article className="content-card"><form className="app-form report-filters" onSubmit={submit}>
      <label>Desde<input type="date" required value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /></label>
      <label>Hasta<input type="date" required value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /></label>
      <button className="app-button" type="submit" disabled={!from || !to || from > to || state.loading}>Consultar</button>
    </form></article>
    {state.loading && validRange && <Notice>Consultando productos vendidos…</Notice>}
    {state.error && <Notice tone="danger" title="No se pudo cargar el ranking">{state.error.message}</Notice>}
    {!validRange && !state.loading && <Notice>Selecciona un periodo para consultar ventas registradas.</Notice>}
    {products && products.length === 0 && <EmptyState title="Consulta sin resultados" description="No hubo ventas de pedidos entregados en el periodo seleccionado." hint="Cambia el periodo para consultar otros pedidos." />}
    {products && products.length > 0 && <article className="content-card"><div className="table-wrapper"><table className="table"><thead><tr><th>Producto</th><th>Unidades vendidas</th><th>Ventas</th></tr></thead><tbody>
      {products.map((item, index) => <tr key={item.idProducto}><td>{index + 1}. {item.producto} · #{item.idProducto}</td><td>{item.unidadesVendidas}</td><td>{formatCurrency(item.ventasProducto)}</td></tr>)}
    </tbody></table></div></article>}
  </section>
}
