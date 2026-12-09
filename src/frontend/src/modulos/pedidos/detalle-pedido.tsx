import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Cargando, ErrorCarga } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha, formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { AsignarRepartidor } from './asignar-repartidor';
import { CambioEstado } from './cambio-estado';
import { EstadoPedidoEtiqueta } from './estado-pedido';
import { servicioPedidos, textoFranja } from './servicio';

const estiloDatos = { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.5rem 1.5rem', margin: 0 } as const;

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <dt className="texto-suave">{titulo}</dt>
      <dd style={{ margin: 0 }}>{children}</dd>
    </>
  );
}

/** AD12 Detalle del pedido (HU-032) con el cambio de estado (HU-033) y la asignación de repartidor (HU-034). */
export default function DetallePedido() {
  const id = Number(useParams().id);
  const { datos: pedido, cargando, error, recargar, setDatos } = useCarga(() => servicioPedidos.obtenerAdmin(id), [id]);

  return (
    <PaginaPanel
      migas="Pedidos / Detalle"
      titulo={pedido ? `Pedido ${pedido.codigo}` : 'Detalle del pedido'}
      descripcion={pedido ? `Creado el ${formatoFecha(pedido.fechaCreacion)} a las ${pedido.fechaCreacion.slice(11, 16)}` : undefined}
      referencia="RF-032 · RN-G2 · RN-13"
    >
      {cargando ? (
        <Cargando />
      ) : error || !pedido ? (
        <ErrorCarga mensaje={error ?? 'No fue posible cargar el pedido.'} alReintentar={recargar} />
      ) : (
        <>
          <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'start' }}>
            <section className="tarjeta">
              <h2>Estado y entrega</h2>
              <dl style={estiloDatos}>
                <Dato titulo="Estado"><EstadoPedidoEtiqueta estado={pedido.estado} /></Dato>
                <Dato titulo="Fecha de entrega">{formatoFecha(pedido.fechaEntrega)}</Dato>
                <Dato titulo="Franja">{textoFranja(pedido)}</Dato>
                <Dato titulo="Repartidor">{pedido.repartidor ?? <span className="texto-suave">Sin asignar</span>}</Dato>
                {pedido.fechaHoraEntregaReal && (
                  <Dato titulo="Entregado el">
                    {formatoFecha(pedido.fechaHoraEntregaReal)} {pedido.fechaHoraEntregaReal.slice(11, 16)}
                  </Dato>
                )}
              </dl>
            </section>

            <CambioEstado pedido={pedido} alCambiar={setDatos} />

            <AsignarRepartidor pedido={pedido} alCambiar={setDatos} />

            <section className="tarjeta">
              <h2>Comprador y destinatario</h2>
              <dl style={estiloDatos}>
                <Dato titulo="Comprador">{pedido.comprador}</Dato>
                <Dato titulo="Cuenta">{pedido.cliente} · {pedido.correoCliente}</Dato>
                <Dato titulo="Destinatario">{pedido.destinatario}</Dato>
                {pedido.telefonoDestinatario && <Dato titulo="Teléfono">{pedido.telefonoDestinatario}</Dato>}
                {pedido.entrega ? (
                  <>
                    <Dato titulo="Dirección">{pedido.entrega.direccion}, {pedido.entrega.barrio}, {pedido.entrega.ciudad}</Dato>
                    <Dato titulo="Zona">{pedido.entrega.zona}</Dato>
                    {pedido.entrega.referencia && <Dato titulo="Referencia">{pedido.entrega.referencia}</Dato>}
                  </>
                ) : (
                  <Dato titulo="Dirección"><span className="texto-suave">Sin dirección registrada</span></Dato>
                )}
                <Dato titulo="Dedicatoria">{pedido.dedicatoria ? `“${pedido.dedicatoria}”` : <span className="texto-suave">Sin dedicatoria</span>}</Dato>
              </dl>
            </section>
          </div>

          <section className="tarjeta" style={{ marginTop: '1.5rem' }}>
            <h2>Productos</h2>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Precio unitario</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {pedido.items.map((item) => (
                    <tr key={item.idProducto}>
                      <td>{item.nombre}</td>
                      <td>{item.cantidad}</td>
                      <td>{formatoPesos(item.precioUnitario)}</td>
                      <td>{formatoPesos(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tabla-pie"><strong>Total: {formatoPesos(pedido.total)}</strong></div>
          </section>

          <section className="tarjeta" style={{ marginTop: '1.5rem' }}>
            <h2>Historial de estados</h2>
            {!pedido.historial.length ? (
              <p className="texto-suave">Aún no hay cambios de estado registrados.</p>
            ) : (
              <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.5rem' }}>
                {pedido.historial.map((h, i) => (
                  <li key={i}>
                    <EstadoPedidoEtiqueta estado={h.estadoNuevo} />{' '}
                    <span className="texto-suave texto-pequeno">
                      {formatoFecha(h.fechaHora)} {h.fechaHora.slice(11, 16)} · {h.usuario}
                    </span>
                    {h.motivo && <div className="texto-pequeno">Motivo: {h.motivo}</div>}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <p style={{ marginTop: '1.5rem' }}>
            <Link to="/admin/pedidos">← Volver al listado</Link>
          </p>
        </>
      )}
    </PaginaPanel>
  );
}
