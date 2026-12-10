import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FilterRadioGroup,
  FilterSelect,
  leerRangoPrecio,
  PriceRangeFilter,
} from './filtros';
import type { CatalogResponse } from './tipos';
import { formatPrice, ProductCard } from './tarjeta-producto';
import { useCatalogQuery, type Result } from './use-consulta-catalogo';
import { useBusquedaUrl } from './use-busqueda-url';

import { useSesion } from '../../estado/sesion';
import { Alerta, Campo, Cargando, Icono } from '../../componentes';
import { CatalogPaginationControls, catalogResultCount } from './paginacion';
import './catalogo-paginacion.css';
import './catalogo.css';
import './catalogo-cliente.css';

const searchDelay = 300;

function CatalogStatus({
  result,
  retry,
}: {
  result: Result<CatalogResponse>;
  retry: () => void;
}) {
  if (result.status === 'loading')
    return <Cargando texto="Cargando productos…" />;
  if (result.status !== 'success') {
    return (
      <div className="catalog-message catalog-status">
        <Alerta tipo="error">No se pudo cargar el catálogo.</Alerta>
        <button
          type="button"
          className="boton boton-secundario"
          onClick={retry}
        >
          Reintentar
        </button>
      </div>
    );
  }
  return null;
}

function CatalogResults({
  query,
  data,
  cliente,
  priceActive,
}: {
  query: string;
  data: CatalogResponse;
  cliente: boolean;
  priceActive: boolean;
}) {
  const search = query ? `?${query}` : '';
  if (
    data.paginacion &&
    data.paginacion.totalProductos > 0 &&
    data.paginacion.pagina > data.paginacion.totalPaginas
  ) {
    return (
      <p className="catalog-message" role="status">
        Esta página no existe. Elige una página disponible.
      </p>
    );
  }
  if (!data.items.length) {
    return (
      <p className="catalog-message" role="status">
        {priceActive
          ? 'No hay productos en ese rango de precio'
          : (() => {
              const criterios = new URLSearchParams(query);
              if (criterios.has('busqueda'))
                return 'No se encontraron productos para tu búsqueda';
              if (criterios.has('categoria'))
                return 'No hay productos en esta categoría';
              if (criterios.has('ocasion'))
                return 'No hay productos para esta ocasión';
              return 'Por el momento no hay productos disponibles.';
            })()}
      </p>
    );
  }

  return (
    <ul className="product-grid" aria-label="Productos">
      {data.items.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          search={search}
          action={
            product.disponibilidad !== 'DISPONIBLE' ? undefined : cliente ? (
              <Link
                className="boton boton-secundario boton-bloque catalogo-c02__purchase"
                to={{ pathname: `/producto/${product.id}`, search }}
                aria-label={`Ver opciones de compra de ${product.nombre}`}
              >
                Ver opciones
              </Link>
            ) : (
              <Link
                className="boton boton-secundario boton-bloque catalogo-v02__add"
                to="/ingresar"
                state={{
                  desde: `/producto/${product.id}${query ? `?${query}` : ''}`,
                }}
                aria-label={`Agregar ${product.nombre} al carrito`}
              >
                <Icono nombre="bolsa" tamano={16} aria-hidden="true" />
                Agregar
              </Link>
            )
          }
        />
      ))}
    </ul>
  );
}

export function CatalogPage() {
  const { sesion, rolActivo } = useSesion();
  const cliente = Boolean(sesion && rolActivo === 'CLIENTE');
  const [params, setParams] = useSearchParams();
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const q = params.get('busqueda') ?? '';
  const {
    valor: search,
    demasiadoLarga: tooLong,
    escribir,
    vaciar,
  } = useBusquedaUrl({ activa: cliente, retraso: searchDelay });
  const query = params.toString();
  const rangoPrecio = leerRangoPrecio(params);
  const parametrosApi = new URLSearchParams(params);
  if (rangoPrecio.error) {
    parametrosApi.delete('precioMin');
    parametrosApi.delete('precioMax');
  }
  const queryApi = parametrosApi.toString();
  const { result, retry, lastData } = useCatalogQuery<CatalogResponse>(
    queryApi ? `/productos?${queryApi}` : '/productos',
  );
  const categoria = params.get('categoria') ?? '';
  const ocasion = params.get('ocasion') ?? '';
  const categories = lastData?.filtros.categorias ?? [];
  const occasions = lastData?.filtros.ocasiones ?? [];

  // Mientras llega la respuesta de una búsqueda nueva se siguen mostrando los
  // productos anteriores (atenuados) en lugar de vaciar la cuadrícula.
  const actualizando = result.status === 'loading' && Boolean(lastData);
  const datosVisibles =
    result.status === 'success'
      ? result.data
      : actualizando
        ? lastData
        : undefined;

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete('pagina');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  function setPriceRange(minimum: string, maximum: string) {
    const next = new URLSearchParams(params);
    next.delete('pagina');
    if (minimum) next.set('precioMin', minimum);
    else next.delete('precioMin');
    if (maximum) next.set('precioMax', maximum);
    else next.delete('precioMax');
    setParams(next);
  }

  return (
    <div
      className={
        cliente
          ? 'catalogo-publico catalogo-c02'
          : 'catalogo-publico catalogo-v02'
      }
    >
      {cliente ? (
        <section className="catalog-banner catalogo-c02__hero">
          <div className="catalogo-c02__container">
            <nav className="catalogo-ruta" aria-label="Ubicación">
              <Link to="/">Inicio</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Catálogo</span>
            </nav>
            <h1>Catálogo de flores</h1>
            <p>Descubre momentos especiales en cada arreglo</p>
            {categories.length > 0 && (
              <ul
                className="catalogo-chips catalogo-c02__quick"
                aria-label="Categorías rápidas"
              >
                {[{ id: '', nombre: 'Todos' }, ...categories].map(
                  ({ id, nombre }) => (
                    <li key={id}>
                      <button
                        type="button"
                        className="catalogo-chip"
                        title={nombre}
                        aria-pressed={categoria === id}
                        onClick={() => setFilter('categoria', id)}
                      >
                        <span className="catalogo-chip__texto">{nombre}</span>
                      </button>
                    </li>
                  ),
                )}
              </ul>
            )}
          </div>
        </section>
      ) : (
        <section className="catalog-banner catalogo-v02__hero">
          <div className="catalogo-v02__container">
            <nav className="catalogo-ruta" aria-label="Ubicación">
              <Link to="/">Inicio</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Catálogo</span>
            </nav>
            <h1>Catálogo de flores</h1>
            <p>Ramos y arreglos frescos, hechos a mano para cada ocasión.</p>
            {categories.length > 0 && (
              <ul
                className="catalogo-chips catalogo-v02__quick-categories"
                aria-label="Categorías rápidas"
              >
                {[{ id: '', nombre: 'Todos' }, ...categories].map(
                  ({ id, nombre }) => (
                    <li key={id}>
                      <button
                        type="button"
                        className="catalogo-chip"
                        title={nombre}
                        aria-pressed={categoria === id}
                        onClick={() => {
                          if (categoria !== id) setFilter('categoria', id);
                        }}
                      >
                        <span className="catalogo-chip__texto">{nombre}</span>
                      </button>
                    </li>
                  ),
                )}
              </ul>
            )}
          </div>
        </section>
      )}
      <div
        className={`catalog-content ${cliente ? 'catalogo-c02__container' : 'catalogo-v02__container'}`}
      >
        {!actualizando && <CatalogStatus result={result} retry={retry} />}
        <section
          className="catalogo-distribucion"
          aria-label="Buscar y filtrar productos"
        >
          {cliente && (
            <div className="catalogo-buscador">
              <Campo
                etiqueta="Buscar por nombre"
                type="search"
                value={search}
                placeholder="Buscar rosas, ramos, girasoles…"
                error={
                  tooLong
                    ? 'La búsqueda admite hasta 150 caracteres.'
                    : undefined
                }
                onChange={(event) => escribir(event.target.value)}
              />
            </div>
          )}
          {cliente ? (
            <aside
              className="catalog-filters catalogo-c02__filters"
              aria-labelledby="catalogo-filtros"
            >
              <div className="catalogo-filtros-titulo">
                <h2 id="catalogo-filtros">Filtros</h2>
                <button
                  type="button"
                  className="boton boton-secundario clear-filters"
                  disabled={!query && !search}
                  onClick={() => {
                    vaciar();
                    setParams(new URLSearchParams());
                  }}
                >
                  Limpiar criterios
                </button>
              </div>
              <button
                type="button"
                className="boton boton-secundario catalogo-c02__toggle"
                aria-expanded={filtrosAbiertos}
                aria-controls="c02-criterios"
                onClick={() => setFiltrosAbiertos(!filtrosAbiertos)}
              >
                {filtrosAbiertos ? 'Ocultar filtros' : 'Elegir filtros'}
              </button>
              <div
                id="c02-criterios"
                className="catalogo-c02__criteria"
                data-open={filtrosAbiertos}
              >
                <h3>Categorías</h3>
                <ul className="catalogo-categorias" aria-label="Categorías">
                  {[{ id: '', nombre: 'Todas' }, ...categories].map(
                    ({ id, nombre }) => (
                      <li key={id}>
                        <button
                          type="button"
                          disabled={!lastData}
                          aria-pressed={categoria === id}
                          onClick={() => {
                            if (categoria !== id) setFilter('categoria', id);
                          }}
                        >
                          {nombre}
                        </button>
                      </li>
                    ),
                  )}
                </ul>
                <FilterSelect
                  label="Ocasión"
                  all="Todas las ocasiones"
                  value={ocasion}
                  items={occasions}
                  disabled={!lastData}
                  onChange={(value) => setFilter('ocasion', value)}
                />
                <PriceRangeFilter
                  minimum={rangoPrecio.minimo}
                  maximum={rangoPrecio.maximo}
                  disabled={!lastData}
                  customer
                  urlError={rangoPrecio.error}
                  onApply={setPriceRange}
                />
              </div>
            </aside>
          ) : (
            <aside className="catalog-filters catalogo-v02__filters">
              <div className="catalogo-filtros-titulo">
                <h2>Filtros</h2>
                <button
                  type="button"
                  className="catalogo-v02__clear"
                  disabled={!query && !search}
                  onClick={() => {
                    vaciar();
                    setParams(new URLSearchParams());
                  }}
                >
                  Limpiar
                </button>
              </div>
              <div className="catalogo-v02__desktop-filters">
                <FilterRadioGroup
                  name="catalogo-categoria"
                  label="Tipo de flor"
                  all="Todas"
                  value={categoria}
                  items={categories}
                  disabled={!lastData}
                  onChange={(value) => setFilter('categoria', value)}
                />
                <FilterRadioGroup
                  name="catalogo-ocasion"
                  label="Ocasión"
                  all="Todas"
                  value={ocasion}
                  items={occasions}
                  disabled={!lastData}
                  onChange={(value) => setFilter('ocasion', value)}
                />
                <PriceRangeFilter
                  minimum={rangoPrecio.minimo}
                  maximum={rangoPrecio.maximo}
                  disabled={!lastData}
                  customer={false}
                  urlError={rangoPrecio.error}
                  onApply={setPriceRange}
                />
              </div>
              <details className="catalogo-v02__mobile-filters">
                <summary>Elegir filtros</summary>
                <div className="catalogo-v02__mobile-fields">
                  <FilterSelect
                    label="Tipo de flor"
                    all="Todas"
                    value={categoria}
                    items={categories}
                    disabled={!lastData}
                    onChange={(value) => setFilter('categoria', value)}
                  />
                  <FilterSelect
                    label="Ocasión"
                    all="Todas"
                    value={ocasion}
                    items={occasions}
                    disabled={!lastData}
                    onChange={(value) => setFilter('ocasion', value)}
                  />
                  <PriceRangeFilter
                    minimum={rangoPrecio.minimo}
                    maximum={rangoPrecio.maximo}
                    disabled={!lastData}
                    customer={false}
                    urlError={rangoPrecio.error}
                    onApply={setPriceRange}
                  />
                </div>
              </details>
            </aside>
          )}
          <div
            className={`catalogo-resultados${actualizando ? ' catalogo-resultados--actualizando' : ''}`}
            aria-busy={actualizando}
          >
            {!cliente && (
              <div className="catalogo-v02__toolbar">
                {datosVisibles ? (
                  <p className="catalogo-contador" aria-live="polite">
                    {catalogResultCount(
                      datosVisibles.paginacion,
                      datosVisibles.items.length,
                    )}
                  </p>
                ) : (
                  <span />
                )}
              </div>
            )}
            {(q ||
              categoria ||
              ocasion ||
              (!rangoPrecio.error &&
                (rangoPrecio.minimo || rangoPrecio.maximo))) && (
              <ul className="active-filters" aria-label="Criterios activos">
                {q && <li>Búsqueda: {q}</li>}
                {categoria && (
                  <li>
                    Categoría:{' '}
                    {categories.find((item) => item.id === categoria)?.nombre ??
                      categoria}
                  </li>
                )}
                {ocasion && (
                  <li>
                    Ocasión:{' '}
                    {occasions.find((item) => item.id === ocasion)?.nombre ??
                      ocasion}
                  </li>
                )}
                {!rangoPrecio.error &&
                  (rangoPrecio.minimo || rangoPrecio.maximo) && (
                    <li>
                      Precio:{' '}
                      {rangoPrecio.minimo
                        ? `desde ${formatPrice(rangoPrecio.minimo)}`
                        : 'sin mínimo'}
                      {' · '}
                      {rangoPrecio.maximo
                        ? `hasta ${formatPrice(rangoPrecio.maximo)}`
                        : 'sin máximo'}
                    </li>
                  )}
              </ul>
            )}
            {datosVisibles && (
              <>
                {cliente && (
                  <p className="catalogo-contador" aria-live="polite">
                    {datosVisibles.paginacion
                      ? catalogResultCount(
                          datosVisibles.paginacion,
                          datosVisibles.items.length,
                        )
                      : datosVisibles.items.length === 1
                        ? '1 producto'
                        : datosVisibles.items.length + ' productos'}
                  </p>
                )}
                <CatalogResults
                  query={query}
                  data={datosVisibles}
                  cliente={cliente}
                  priceActive={Boolean(
                    !rangoPrecio.error &&
                    (rangoPrecio.minimo || rangoPrecio.maximo),
                  )}
                />
              </>
            )}
            {result.status !== 'error' && lastData?.paginacion && (
              <CatalogPaginationControls
                paginacion={lastData.paginacion}
                query={query}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
