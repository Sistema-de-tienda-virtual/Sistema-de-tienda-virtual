import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alerta, Cargando, CampoSelect, Campo, ErrorCarga, EtiquetaEstado, Vacio } from '../../componentes';
import { PaginaPanel } from '../../layouts/layout-panel';
import { NOMBRE_ROL } from '../../estado/tipos';
import { useCarga } from '../../utilidades/use-carga';
import { ROLES_PERSONAL, servicioUsuarios } from './servicio';

/** AD50 Usuarios y roles. HU-006. */
export default function ListadoUsuarios() {
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  const [borrador, setBorrador] = useState({ busqueda: '', rol: '', estado: '' });
  const [filtros, setFiltros] = useState(borrador);
  const { datos, cargando, error, recargar } = useCarga(() => servicioUsuarios.listar(filtros), [filtros]);

  function filtrar(e: FormEvent) {
    e.preventDefault();
    setFiltros(borrador);
  }
  function limpiar() {
    const vacio = { busqueda: '', rol: '', estado: '' };
    setBorrador(vacio);
    setFiltros(vacio);
  }

  return (
    <PaginaPanel
      migas="Usuarios y roles"
      titulo="Usuarios y roles"
      descripcion="Cuentas del equipo de Aroma de Rosas y sus roles."
      referencia="RF-006 · RN-06 · RN-G6"
      acciones={<Link to="nuevo" className="boton boton-primario">+ Nueva cuenta</Link>}
    >
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
      <form className="barra-filtros" onSubmit={filtrar}>
        <Campo etiqueta="Buscar" placeholder="Nombre o correo" value={borrador.busqueda} onChange={(e) => setBorrador((b) => ({ ...b, busqueda: e.target.value }))} />
        <CampoSelect etiqueta="Rol" className="campo-corto" value={borrador.rol} onChange={(e) => setBorrador((b) => ({ ...b, rol: e.target.value }))}>
          <option value="">Todos</option>
          {ROLES_PERSONAL.map((r) => <option key={r} value={r}>{NOMBRE_ROL[r]}</option>)}
        </CampoSelect>
        <CampoSelect etiqueta="Estado" className="campo-corto" value={borrador.estado} onChange={(e) => setBorrador((b) => ({ ...b, estado: e.target.value }))}>
          <option value="">Todos</option>
          <option value="ACTIVO">Activo</option>
          <option value="DESACTIVADO">Desactivado</option>
          <option value="BLOQUEADO">Bloqueado</option>
        </CampoSelect>
        <button type="submit" className="boton boton-secundario">Filtrar</button>
        <button type="button" className="boton boton-secundario" onClick={limpiar}>Limpiar filtros</button>
      </form>

      <section className="tarjeta">
        {cargando ? (
          <Cargando />
        ) : error ? (
          <ErrorCarga mensaje={error} alReintentar={recargar} />
        ) : !datos?.length ? (
          <Vacio titulo="No hay cuentas que coincidan">Prueba con otros filtros o crea una cuenta nueva.</Vacio>
        ) : (
          <>
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Roles</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.map((u) => (
                    <tr key={u.id}>
                      <td>{u.nombre}</td>
                      <td>{u.correo}</td>
                      <td>{u.roles.map((r) => NOMBRE_ROL[r]).join(', ')}</td>
                      <td><EtiquetaEstado estado={u.estado} /></td>
                      <td><Link to={String(u.id)}>Ver / Editar →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tabla-pie">Mostrando {datos.length} cuenta{datos.length === 1 ? '' : 's'}</div>
          </>
        )}
      </section>
    </PaginaPanel>
  );
}
