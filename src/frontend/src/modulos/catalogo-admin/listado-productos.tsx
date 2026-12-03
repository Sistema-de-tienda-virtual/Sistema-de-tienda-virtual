import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alerta, Campo, CampoSelect, Cargando, ErrorCarga, EtiquetaEstado, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { formatoPesos } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { servicioCatalogoAdmin } from './servicio';

/** AD20 Productos. HU-009 a HU-011. */
export default function ListadoProductos() {
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  const vacio = { busqueda: '', categoria: '', estado: '' };
  const [borrador, setBorrador] = useState(vacio);
  const [filtros, setFiltros] = useState(vacio);
  const { datos, cargando, error, recargar } = useCarga(() => servicioCatalogoAdmin.listarProductos(filtros), [filtros]);
  const { datos: categorias } = useCarga(() => servicioCatalogoAdmin.listarEtiquetas('categorias'), []);

  function filtrar(e: FormEvent) {
    e.preventDefault();
    setFiltros(borrador);
  }

  return (
    <PaginaPanel
      migas="Productos"
      titulo="Productos"
      descripcion="Mantén el catálogo de Aroma de Rosas al día."
      referencia="RF-009 a RF-011"
      acciones={<Link to="nuevo" className="boton boton-primario">+ Nuevo producto</Link>}
    >
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <form className="barra-filtros" onSubmit={filtrar}>
        <Campo etiqueta="Buscar" placeholder="Nombre, categoría u ocasión" value={borrador.busqueda} onChange={(e) => setBorrador((b) => ({ ...b, busqueda: e.target.value }))} />
        <CampoSelect etiqueta="Categoría" className="campo-corto" value={borrador.categoria} onChange={(e) => setBorrador((b) => ({ ...b, categoria: e.target.value }))}>
          <option value="">Todas</option>
          {categorias?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </CampoSelect>
        <CampoSelect etiqueta="Estado" className="campo-corto" value={borrador.estado} onChange={(e) => setBorrador((b) => ({ ...b, estado: e.target.value }))}>
          <option value="">Todos</option>
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </CampoSelect>
        <button type="submit" className="boton boton-secundario">Filtrar</button>
        <button type="button" className="boton boton-secundario" onClick={() => { setBorrador(vacio); setFiltros(vacio); }}>
          Limpiar filtros
        </button>
      </form>

      <section className="tarjeta">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo="No hay productos que coincidan">Prueba con otros filtros o crea un producto nuevo.</Vacio>
        ) : (
          <>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Precio COP</th>
                    <th>Stock</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.codigo}</strong></td>
                      <td>{p.nombre}</td>
                      <td>{p.categoria}</td>
                      <td>{formatoPesos(p.precio)}</td>
                      <td>{p.stock}</td>
                      <td><EtiquetaEstado estado={p.estado === 'ACTIVO' && p.stock === 0 ? 'AGOTADO' : p.estado} /></td>
                      <td><Link to={String(p.id)}>Ver / Editar →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tabla-pie">Mostrando {datos.length} producto{datos.length === 1 ? '' : 's'}</div>
          </>
        )}
      </section>

      <section className="alerta alerta-info" style={{ marginTop: '1.5rem' }}>
        <div>
          <strong style={{ fontFamily: 'var(--fuente-titulos)' }}>Inventario trazable</strong>
          <p>El stock se actualiza desde Inventario mediante entradas, ventas o merma.</p>
        </div>
      </section>
    </PaginaPanel>
  );
}
