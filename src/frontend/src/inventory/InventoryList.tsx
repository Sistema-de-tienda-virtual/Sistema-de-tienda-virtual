
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../components/ui/EmptyState'
import { Notice } from '../components/ui/Notice'
import { Pagination } from '../components/ui/Pagination'
import {
  inventoryService,
  type InventoryPage,
  type InventoryRecord,
  type InventoryStockFilter,
} from '../services/inventory.service'

type StockFilter = 'all' | 'available' | 'low' | 'empty'

const apiFilter: Record<StockFilter, InventoryStockFilter> = {
  all: 'ALL',
  available: 'AVAILABLE',
  low: 'LOW',
  empty: 'EMPTY',
}

type RequestState = {
  data: InventoryPage<InventoryRecord> | null
  loading: boolean
  error: Error | null
}

function stockState(
  product: InventoryRecord,
): Exclude<StockFilter, 'all'> {
  if (product.stockActual === 0) return 'empty'

  if (
    product.umbralStockMinimo !== null &&
    product.stockActual <= product.umbralStockMinimo
  ) {
    return 'low'
  }

  return 'available'
}

const stateLabel: Record<Exclude<StockFilter, 'all'>, string> = {
  available: 'Disponible',
  low: 'Stock bajo',
  empty: 'Agotado',
}

const filterLabel: Record<StockFilter, string> = {
  all: 'Todos los estados',
  available: 'Disponible',
  low: 'Stock bajo',
  empty: 'Agotado',
}

export function InventoryList() {
  const [page, setPage] = useState(0)
  const [draftQuery, setDraftQuery] = useState('')
  const [activeQuery, setActiveQuery] = useState('')
  const [draftFilter, setDraftFilter] = useState<StockFilter>('all')
  const [activeFilter, setActiveFilter] = useState<StockFilter>('all')
  const [refresh, setRefresh] = useState(0)
  const [refreshMessage, setRefreshMessage] = useState('')

  const [request, setRequest] = useState<RequestState>({
    data: null,
    loading: true,
    error: null,
  })

  const refreshingRef = useRef(false)

  useEffect(() => {
    let active = true

    setRequest(current => ({
      ...current,
      loading: true,
      error: null,
    }))

    void inventoryService
      .list(page, 20, activeQuery, apiFilter[activeFilter])
      .then(data => {
        if (!active) return

        if (data.totalPaginas > 0 && page >= data.totalPaginas) {
          setPage(data.totalPaginas - 1)
          return
        }

        if (data.totalPaginas === 0 && page !== 0) {
          setPage(0)
          return
        }

        setRequest({
          data,
          loading: false,
          error: null,
        })

        if (refreshingRef.current) {
          refreshingRef.current = false
          setRefreshMessage('Inventario actualizado correctamente.')
        }
      })
      .catch((reason: unknown) => {
        if (!active) return

        const error =
          reason instanceof Error
            ? reason
            : new Error(String(reason))

        setRequest(current => ({
          ...current,
          loading: false,
          error,
        }))

        if (refreshingRef.current) {
          refreshingRef.current = false
        }
      })

    return () => {
      active = false
    }
  }, [page, activeQuery, activeFilter, refresh])

  const data = request.data
  const records = data?.items ?? []

  const lowCount = records.filter(
    item => stockState(item) === 'low',
  ).length

  const emptyCount = records.filter(
    item => stockState(item) === 'empty',
  ).length

  const hasActiveFilters = Boolean(
    activeQuery || activeFilter !== 'all',
  )

  const criteriaChanged =
    draftQuery.trim() !== activeQuery ||
    draftFilter !== activeFilter

  function applyFilters() {
    setRefreshMessage('')
    setActiveQuery(draftQuery.trim())
    setActiveFilter(draftFilter)
    setPage(0)
  }

  function clearFilters() {
    setDraftQuery('')
    setActiveQuery('')
    setDraftFilter('all')
    setActiveFilter('all')
    setPage(0)
    setRefreshMessage('')
  }

  function refreshInventory() {
    if (request.loading) return

    refreshingRef.current = true
    setRefreshMessage('')
    setRefresh(value => value + 1)
  }

  return (
    <section className="page inventory-page">
      <header className="page-heading inventory-page__heading">
        <div>
          <span className="page-eyebrow">
            GESTIÓN DE EXISTENCIAS
          </span>

          <h1>Inventario</h1>

          <p>
            Controla las existencias y consulta los movimientos registrados.
          </p>
        </div>
      </header>

      {request.error && (
        <Notice
          tone="danger"
          title="No se pudo actualizar el inventario"
        >
          {request.error.message ||
            'No fue posible conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.'}

          <button
            className="inventory-retry"
            type="button"
            onClick={refreshInventory}
            disabled={request.loading}
          >
            Reintentar
          </button>
        </Notice>
      )}

      {refreshMessage && (
        <p
          className="inventory-feedback inventory-feedback--success"
          role="status"
        >
          {refreshMessage}
        </p>
      )}

      {request.loading && !data ? (
        <Notice>Cargando inventario…</Notice>
      ) : (
        data && (
          <>
            {request.loading && (
              <p
                className="inventory-feedback"
                role="status"
                aria-live="polite"
              >
                Consultando inventario actualizado…
              </p>
            )}

            <div
              className="stats-grid inventory-summary"
              aria-live="polite"
            >
              <article className="dashboard-stat">
                <span className="dashboard-stat__label">
                  Productos encontrados
                </span>
                <strong>{data.totalElementos}</strong>
              </article>

              <article className="dashboard-stat">
                <span className="dashboard-stat__label">
                  Unidades en esta página
                </span>
                <strong>
                  {records.reduce(
                    (sum, item) => sum + item.stockActual,
                    0,
                  )}
                </strong>
              </article>

              <article className="dashboard-stat">
                <span className="dashboard-stat__label">
                  Alertas en esta página
                </span>
                <strong>{lowCount + emptyCount}</strong>
              </article>
            </div>

            <article className="content-card inventory-card">
              <div className="section-heading inventory-card__heading">
                <div>
                  <h2>Existencias</h2>
                  <p>
                    {data.totalElementos} productos
                    {hasActiveFilters
                      ? ' coinciden con los criterios'
                      : ' con registro de inventario'}
                  </p>
                </div>

                <button
                  className="app-button"
                  type="button"
                  onClick={refreshInventory}
                  disabled={request.loading}
                  aria-busy={request.loading}
                >
                  {request.loading && data
                    ? 'Actualizando…'
                    : 'Actualizar datos'}
                </button>
              </div>

              <div
                className="inventory-toolbar"
                role="search"
                aria-label="Buscar y filtrar inventario"
              >
                <label className="inventory-search">
                  <span>Buscar por nombre o ID</span>

                  <input
                    type="search"
                    value={draftQuery}
                    onChange={event =>
                      setDraftQuery(event.target.value)
                    }
                    onKeyDown={event => {
                      if (event.key === 'Enter') applyFilters()
                    }}
                    placeholder="Ej. Rosa o 12"
                    aria-label="Buscar por nombre o ID"
                  />
                </label>

                <label className="inventory-filter">
                  <span>Estado del stock</span>

                  <select
                    value={draftFilter}
                    onChange={event =>
                      setDraftFilter(
                        event.target.value as StockFilter,
                      )
                    }
                    aria-label="Estado del stock"
                  >
                    <option value="all">Todos los estados</option>
                    <option value="available">Disponible</option>
                    <option value="low">Stock bajo</option>
                    <option value="empty">Agotado</option>
                  </select>
                </label>

                <div className="inventory-toolbar__actions">
                  <button
                    className="inventory-filter-button"
                    type="button"
                    onClick={applyFilters}
                    disabled={request.loading || !criteriaChanged}
                  >
                    Filtrar
                  </button>

                  <button
                    className="inventory-clear-button"
                    type="button"
                    onClick={clearFilters}
                    disabled={
                      request.loading ||
                      (!draftQuery &&
                        draftFilter === 'all' &&
                        !activeQuery &&
                        activeFilter === 'all')
                    }
                  >
                    Limpiar filtros
                  </button>
                </div>
              </div>

              <p
                className="inventory-data-note"
                aria-live="polite"
              >
                {hasActiveFilters
                  ? `Filtros aplicados en el servidor: ${[
                      activeQuery && `búsqueda “${activeQuery}”`,
                      activeFilter !== 'all' &&
                        filterLabel[activeFilter],
                    ]
                      .filter(Boolean)
                      .join(' · ')}.`
                  : 'Sin filtros activos. La búsqueda y el estado se aplican en el servidor antes de paginar.'}

                {criteriaChanged
                  ? ' Hay cambios sin aplicar.'
                  : ''}
              </p>

              <div
                className="table-wrapper inventory-table-region"
                aria-busy={request.loading}
              >
                <table className="table inventory-table">
                  <caption className="sr-only">
                    Existencias y acciones para cada producto
                  </caption>

                  <colgroup>
                    <col className="inventory-col-product" />
                    <col className="inventory-col-stock" />
                    <col className="inventory-col-minimum" />
                    <col className="inventory-col-status" />
                    <col className="inventory-col-actions" />
                  </colgroup>

                  <thead>
                    <tr>
                      <th className="inventory-heading-product" scope="col">
                        PRODUCTO
                      </th>
                      <th scope="col">EXISTENCIAS</th>
                      <th scope="col">UMBRAL MÍNIMO</th>
                      <th scope="col">ESTADO</th>
                      <th scope="col">ACCIONES</th>
                    </tr>
                  </thead>

                  <tbody>
                    {records.map(item => {
                      const productState = stockState(item)
                      const id = item.idProducto

                      return (
                        <tr key={id}>
                          <td className="inventory-product-cell">
                            <span className="inventory-product-name">
                              {item.nombre}
                            </span>
                          </td>

                          <td className="inventory-number">
                            {item.stockActual}
                          </td>

                          <td className="inventory-number">
                            {item.umbralStockMinimo ?? 'Sin umbral'}
                          </td>

                          <td className="inventory-status-cell">
                            <span
                              className={`inventory-status inventory-status--${productState}`}
                            >
                              {stateLabel[productState]}
                            </span>
                          </td>

                          <td className="inventory-actions-cell">
                            <div
                              className="inventory-actions"
                              aria-label={`Acciones para producto ${id}`}
                            >
                              <Link
                                className="inventory-action"
                                to={`/admin/inventario/producto/${id}`}
                              >
                                Detalle
                              </Link>

                              <Link
                                className="inventory-action"
                                to={`/admin/inventario/movimientos/${id}`}
                              >
                                Movimientos
                              </Link>

                              <Link
                                className="inventory-action"
                                to={`/admin/inventario/entrada/${id}`}
                              >
                                Entrada
                              </Link>

                              <Link
                                className="inventory-action"
                                to={`/admin/inventario/merma/${id}`}
                              >
                                Merma
                              </Link>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {data.totalElementos === 0 && (
                <EmptyState
                  title={
                    hasActiveFilters
                      ? 'No encontramos coincidencias'
                      : 'No hay productos en el inventario'
                  }
                  description={
                    hasActiveFilters
                      ? 'No hay productos que coincidan con la búsqueda y el estado seleccionados.'
                      : 'Todavía no existen registros de inventario.'
                  }
                  hint={
                    hasActiveFilters
                      ? 'Cambia los criterios o limpia los filtros para consultar todo el inventario.'
                      : undefined
                  }
                />
              )}

              <div className="inventory-pagination">
                <span>
                  Mostrando {records.length} de {data.totalElementos}{' '}
                  productos filtrados
                </span>

                <Pagination
                  page={page + 1}
                  pageCount={Math.max(1, data.totalPaginas)}
                  onChange={next => setPage(next - 1)}
                />
              </div>
            </article>
          </>
        )
      )}
    </section>
  )
}
