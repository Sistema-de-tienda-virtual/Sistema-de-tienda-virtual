import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Campo, CampoSelect, Cargando, ErrorCarga, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha, formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from './estado-pedido';
import { ESTADOS_PEDIDO, NOMBRE_ESTADO_PEDIDO, servicioPedidos, textoFranja, type FiltrosPedidos } from './servicio';

const SIN_FILTROS: Required<FiltrosPedidos> = { busqueda: '', estado: '', fecha: '' };

/** AD11 Pedidos. HU-032: todos los pedidos, filtrables por estado y fecha de entrega. */
export default function ListadoPedidos() {
  const [borrador, setBorrador] = useState(SIN_FILTROS);
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const { datos, cargando, error, recargar } = useCarga(() => servicioPedidos.listarAdmin(filtros), [filtros]);
  const hayFiltros = Object.values(filtros).some(Boolean);

  function filtrar(e: FormEvent) {
    e.preventDefault();
    setFiltros(borrador);
  }
  function limpiar() {
    setBorrador(SIN_FILTROS);
    setFiltros(SIN_FILTROS);
  }

  return (
    <PaginaPanel
      migas="Pedidos"
      titulo="Pedidos"
      descripcion="Todos los pedidos de la floristería, del más reciente al más antiguo."
      referencia="RF-032 · HU-032"
    >
      <form className="barra-filtros" onSubmit={filtrar}>
        <Campo
          etiqueta="Buscar"
          placeholder="Código, cliente o destinatario"
          value={borrador.busqueda}
          onChange={(e) => setBorrador((b) => ({ ...b, busqueda: e.target.value }))}
        />
        <CampoSelect etiqueta="Estado" className="campo-corto" value={borrador.estado} onChange={(e) => setBorrador((b) => ({ ...b, estado: e.target.value }))}>
          <option value="">Todos</option>
          {ESTADOS_PEDIDO.map((estado) => <option key={estado} value={estado}>{NOMBRE_ESTADO_PEDIDO[estado]}</option>)}
        </CampoSelect>
        <Campo
          etiqueta="Fecha de entrega"
          type="date"
          className="campo-corto"
          value={borrador.fecha}
          onChange={(e) => setBorrador((b) => ({ ...b, fecha: e.target.value }))}
        />
        <button type="submit" className="boton boton-secundario">Filtrar</button>
        <button type="button" className="boton boton-secundario" onClick={limpiar}>Limpiar filtros</button>
      </form>

      <section className="tarjeta">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo={hayFiltros ? 'No hay pedidos que coincidan' : 'Aún no hay pedidos'}>
            {hayFiltros ? 'Prueba con otros filtros.' : 'Los pedidos aparecerán aquí cuando los clientes confirmen sus compras.'}
          </Vacio>
        ) : (
          <>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Cliente</th>
                    <th>Destinatario</th>
                    <th>Entrega</th>
                    <th>Repartidor</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.codigo}</strong>
                        <div className="texto-pequeno texto-suave">{formatoFecha(p.fechaCreacion)}</div>
                      </td>
                      <td>{p.cliente}</td>
                      <td>{p.destinatario}</td>
                      <td>
                        {formatoFecha(p.fechaEntrega)}
                        <div className="texto-pequeno texto-suave">{textoFranja(p)}</div>
                      </td>
                      <td>{p.repartidor ?? <span className="texto-suave">Sin asignar</span>}</td>
                      <td>{formatoPesos(p.total)}</td>
                      <td><EstadoPedidoEtiqueta estado={p.estado} /></td>
                      <td><Link to={String(p.id)}>Ver detalle →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tabla-pie">Mostrando {datos.length} pedido{datos.length === 1 ? '' : 's'}</div>
          </>
        )}
      </section>
    </PaginaPanel>
  );
}
