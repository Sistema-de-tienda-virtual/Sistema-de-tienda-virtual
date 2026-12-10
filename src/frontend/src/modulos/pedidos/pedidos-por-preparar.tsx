import { useState, type FormEvent } from 'react';
import { Alerta, Campo, CampoSelect, Cargando, ErrorCarga, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha, formatoPesos, hoyIso } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { EstadoPedidoEtiqueta } from './estado-pedido';
import { servicioPedidos, textoFranja, type DetallePedido } from './servicio';

type Filtros = { estado: string; busqueda: string };
const SIN_FILTROS: Filtros = { estado: '', busqueda: '' };

function cuandoEntrega(fecha: string) {
  return fecha === hoyIso() ? 'Hoy' : formatoFecha(fecha);
}

/** Detalle del pedido elegido con la acción de iniciar la preparación. */
function DetallePreparacion({ id, alCerrar, alCambiar }: { id: number; alCerrar: () => void; alCambiar: () => void }) {
  const { datos: pedido, cargando, error, recargar } = useCarga(() => servicioPedidos.obtenerPorPreparar(id), [id]);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  const [actualizado, setActualizado] = useState<DetallePedido | null>(null);
  const vista = actualizado ?? pedido;

  async function iniciar() {
    setOcupado(true);
    setAviso(null);
    try {
      setActualizado(await servicioPedidos.iniciarPreparacion(id));
      setAviso({ tipo: 'exito', texto: 'El pedido quedó En preparación.' });
      alCambiar();
    } catch (e) {
      setAviso({ tipo: 'error', texto: e instanceof Error ? e.message : 'No fue posible cambiar el estado.' });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-detalle-preparacion">
      {cargando ? (
        <Cargando />
      ) : error || !vista ? (
        <ErrorCarga mensaje={error ?? 'No fue posible cargar el pedido.'} alReintentar={recargar} />
      ) : (
        <>
          <div className="fila-titulo">
            <h2 id="titulo-detalle-preparacion">Pedido {vista.codigo}</h2>
            <EstadoPedidoEtiqueta estado={vista.estado} />
          </div>
          <p className="texto-suave texto-pequeno">
            Entrega {cuandoEntrega(vista.fechaEntrega).toLowerCase()} de {textoFranja(vista)} · Para {vista.destinatario}
            {vista.entrega ? ` · ${vista.entrega.zona}` : ''}
          </p>

          <ul className="lista-filas">
            {vista.items.map((item) => (
              <li key={item.idProducto}>
                <span><strong>{item.cantidad} ×</strong> {item.nombre}</span>
                <span className="texto-suave">{formatoPesos(item.subtotal)}</span>
              </li>
            ))}
          </ul>

          {vista.dedicatoria && (
            <p style={{ marginTop: 'var(--espacio-4)' }}>
              <strong>Dedicatoria para la tarjeta:</strong> “{vista.dedicatoria}”
            </p>
          )}

          {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}

          <div className="fila-acciones" style={{ marginTop: 'var(--espacio-4)' }}>
            {vista.estado === 'CONFIRMADO' && (
              <button type="button" className="boton boton-primario" onClick={iniciar} disabled={ocupado}>
                {ocupado ? 'Guardando…' : 'Iniciar preparación'}
              </button>
            )}
            <button type="button" className="boton boton-secundario" onClick={alCerrar}>
              Cerrar
            </button>
          </div>
          {vista.estado === 'EN_PREPARACION' && (
            <p className="texto-suave texto-pequeno">
              El administrador asigna el repartidor y marca la salida a reparto.
            </p>
          )}
        </>
      )}
    </section>
  );
}

/**
 * E02 Pedidos por preparar (HU-033). Confirmados y en preparación, primero los de entrega
 * más cercana. El personal inicia la preparación; el resto del ciclo es del administrador.
 */
export default function PedidosPorPreparar() {
  const [borrador, setBorrador] = useState<Filtros>(SIN_FILTROS);
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [elegido, setElegido] = useState<number | null>(null);
  const { datos, cargando, error, recargar } = useCarga(
    () => servicioPedidos.listarPorPreparar({ estado: filtros.estado || undefined, busqueda: filtros.busqueda.trim() || undefined }),
    [filtros],
  );

  function filtrar(e: FormEvent) {
    e.preventDefault();
    setFiltros(borrador);
  }

  function limpiar() {
    setBorrador(SIN_FILTROS);
    setFiltros(SIN_FILTROS);
  }

  const porIniciar = datos?.filter((p) => p.estado === 'CONFIRMADO').length ?? 0;

  return (
    <PaginaPanel
      migas="Pedidos por preparar"
      titulo="Pedidos por preparar"
      descripcion="Consulta los pedidos pendientes, revisa sus productos e inicia la preparación."
      referencia="E02 · HU-033"
    >
      <form className="barra-filtros" onSubmit={filtrar}>
        <Campo
          etiqueta="Buscar"
          placeholder="Número de pedido o cliente"
          value={borrador.busqueda}
          maxLength={100}
          onChange={(e) => setBorrador((b) => ({ ...b, busqueda: e.target.value }))}
        />
        <CampoSelect
          etiqueta="Estado"
          className="campo-corto"
          value={borrador.estado}
          onChange={(e) => setBorrador((b) => ({ ...b, estado: e.target.value }))}
        >
          <option value="">Todos</option>
          <option value="CONFIRMADO">Confirmado</option>
          <option value="EN_PREPARACION">En preparación</option>
        </CampoSelect>
        <button type="submit" className="boton boton-secundario">Filtrar</button>
        <button type="button" className="boton boton-secundario" onClick={limpiar}>Limpiar filtros</button>
      </form>

      <section className="tarjeta">
        <h2>Pedidos pendientes</h2>
        {cargando && !datos ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo="No hay pedidos por preparar">Los pedidos confirmados aparecen aquí.</Vacio>
        ) : (
          <>
            <p className="texto-suave texto-pequeno">
              {porIniciar} por iniciar · prioriza los pedidos con entrega más cercana.
            </p>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th scope="col">Pedido</th>
                    <th scope="col">Productos</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Entrega</th>
                    <th scope="col">Estado</th>
                    <th scope="col"><span className="solo-lectores">Acción</span></th>
                  </tr>
                </thead>
                <tbody>
                  {datos.map((p) => (
                    <tr key={p.id} aria-current={elegido === p.id ? 'true' : undefined}>
                      <th scope="row">{p.codigo}</th>
                      <td>{p.productos || '—'}</td>
                      <td>{p.cliente}</td>
                      <td>
                        {cuandoEntrega(p.fechaEntrega)}
                        <div className="texto-pequeno texto-suave">{textoFranja(p)}</div>
                      </td>
                      <td><EstadoPedidoEtiqueta estado={p.estado} /></td>
                      <td>
                        <button
                          type="button"
                          className={`boton ${p.estado === 'CONFIRMADO' ? 'boton-primario' : 'boton-secundario'}`}
                          onClick={() => setElegido(p.id)}
                        >
                          Ver detalle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {elegido !== null && (
        <div style={{ marginTop: 'var(--espacio-5)' }}>
          <DetallePreparacion key={elegido} id={elegido} alCerrar={() => setElegido(null)} alCambiar={recargar} />
        </div>
      )}
    </PaginaPanel>
  );
}
