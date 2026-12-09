import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Alerta, Cargando, Confirmacion, ErrorCarga, EtiquetaEstado } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoFecha, formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { servicioCatalogoAdmin } from './servicio';

/** AD24 Detalle del producto y AD25 Desactivar producto. HU-011 (RN-16). */
export default function DetalleProducto() {
  const id = Number(useParams().id);
  const avisoInicial = (useLocation().state as { aviso?: string } | null)?.aviso;
  const { datos: p, cargando, error, recargar, setDatos } = useCarga(() => servicioCatalogoAdmin.obtenerProducto(id), [id]);
  const [aviso, setAviso] = useState(avisoInicial);
  const [falla, setFalla] = useState<string>();
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function cambiarEstado() {
    if (!p) return;
    const nuevo = p.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    setOcupado(true);
    setFalla(undefined);
    try {
      setDatos(await servicioCatalogoAdmin.cambiarEstadoProducto(p.id, nuevo));
      setAviso(nuevo === 'INACTIVO' ? 'El producto se desactivó y ya no aparece en el catálogo público.' : 'El producto se reactivó.');
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible cambiar el estado.');
    } finally {
      setOcupado(false);
      setConfirmar(false);
    }
  }

  return (
    <PaginaPanel
      migas="Productos"
      titulo={p?.nombre ?? 'Producto'}
      descripcion={p ? `${p.codigo} · ${p.categoria}` : undefined}
      referencia="RF-009 a RF-011"
      acciones={p && <Link to="editar" className="boton boton-primario">Editar producto</Link>}
    >
      {cargando ? (
        <Cargando />
      ) : error || !p ? (
        <ErrorCarga mensaje={error ?? 'El producto no existe.'} alReintentar={recargar} />
      ) : (
        <>
          {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
          {falla && <Alerta tipo="error">{falla}</Alerta>}
          <div className="rejilla-tarjetas">
            <section className="tarjeta">
              <h2>Información comercial</h2>
              <p>{p.descripcion}</p>
              <dl className="lista-datos">
                <dt>Precio</dt><dd>{formatoPesos(p.precio)}</dd>
                <dt>Categoría</dt><dd>{p.categoria}</dd>
                <dt>Ocasiones</dt><dd>{p.nombresOcasiones || 'Sin ocasiones'}</dd>
                <dt>Fecha de ingreso</dt><dd>{formatoFecha(p.fechaIngreso)}</dd>
                <dt>Vida útil</dt><dd>{p.vidaUtilDias ? `${p.vidaUtilDias} días` : 'Sin definir'}</dd>
                <dt>Estado</dt><dd><EtiquetaEstado estado={p.estado} /></dd>
              </dl>
            </section>
            <section className="tarjeta">
              <h2>Inventario</h2>
              <p style={{ fontSize: 'var(--texto-2xl)', fontFamily: 'var(--fuente-titulos)', margin: 0 }}>{p.stock} unidades</p>
              <p className="texto-suave texto-pequeno">
                {p.umbralStockMinimo !== null ? `Umbral de alerta: ${p.umbralStockMinimo}. ` : ''}
                El stock se actualiza desde Inventario mediante entradas, ventas o merma.
              </p>
              <hr className="separador" />
              {p.estado === 'ACTIVO' ? (
                <button type="button" className="boton boton-contorno" onClick={() => setConfirmar(true)}>Desactivar producto</button>
              ) : (
                <button type="button" className="boton boton-secundario" onClick={() => setConfirmar(true)}>Reactivar producto</button>
              )}
            </section>
          </div>
          <p className="enlace-volver">
            <Link to="/admin/productos">← Volver al listado</Link>
          </p>
          <Confirmacion
            abierto={confirmar}
            titulo={p.estado === 'ACTIVO' ? '¿Desactivar este producto?' : '¿Reactivar este producto?'}
            textoConfirmar={p.estado === 'ACTIVO' ? 'Desactivar' : 'Reactivar'}
            peligro={p.estado === 'ACTIVO'}
            ocupado={ocupado}
            alConfirmar={cambiarEstado}
            alCancelar={() => setConfirmar(false)}
          >
            <p className="texto-suave">
              {p.estado === 'ACTIVO'
                ? 'Dejará de mostrarse en el catálogo público. Su historial de ventas y movimientos de inventario se conserva.'
                : 'Volverá a mostrarse en el catálogo público.'}
            </p>
          </Confirmacion>
        </>
      )}
    </PaginaPanel>
  );
}
