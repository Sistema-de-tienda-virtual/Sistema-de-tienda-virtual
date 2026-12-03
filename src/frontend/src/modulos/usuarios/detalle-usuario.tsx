import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Alerta, Cargando, Confirmacion, ErrorCarga, EtiquetaEstado } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { useSesion } from '../../estado/sesion';
import { NOMBRE_ROL } from '../../estado/tipos';
import { formatoFecha } from '../../utilidades/formato';
import { useCarga } from '../../utilidades/use-carga';
import { SelectorRoles } from './selector-roles';
import { ROLES_PERSONAL, servicioUsuarios, type RolPersonal } from './servicio';

/** AD52 Detalle de la cuenta, cambio de roles y AD53 desactivar. HU-006. */
export default function DetalleUsuario() {
  const id = Number(useParams().id);
  const avisoInicial = (useLocation().state as { aviso?: string } | null)?.aviso;
  const { usuario } = useSesion();
  const { datos: cuenta, cargando, error, recargar, setDatos } = useCarga(() => servicioUsuarios.obtener(id), [id]);

  const [roles, setRoles] = useState<RolPersonal[] | null>(null);
  const [errorRoles, setErrorRoles] = useState<string>();
  const [aviso, setAviso] = useState(avisoInicial);
  const [falla, setFalla] = useState<string>();
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const rolesPersonal = (cuenta?.roles.filter((r) => r !== 'CLIENTE') ?? []) as RolPersonal[];
  const seleccion = roles ?? rolesPersonal;
  const cambiaron = roles !== null && [...seleccion].sort().join() !== [...rolesPersonal].sort().join();
  const esPropia = cuenta?.id === usuario?.id;

  async function guardarRoles() {
    if (!seleccion.length) return setErrorRoles('Selecciona al menos un rol.');
    setErrorRoles(undefined);
    setFalla(undefined);
    setOcupado(true);
    try {
      const actualizada = await servicioUsuarios.cambiarRoles(id, seleccion);
      setDatos(actualizada);
      setRoles(null);
      setAviso('Los roles se actualizaron correctamente.');
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible guardar los roles.');
    } finally {
      setOcupado(false);
    }
  }

  async function levantarBloqueo() {
    setOcupado(true);
    setFalla(undefined);
    try {
      setDatos(await servicioUsuarios.cambiarEstado(id, 'ACTIVO'));
      setAviso('Se levantó el bloqueo temporal.');
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible levantar el bloqueo.');
    } finally {
      setOcupado(false);
    }
  }

  async function cambiarEstado() {
    if (!cuenta) return;
    const nuevo = cuenta.estado === 'DESACTIVADO' ? 'ACTIVO' : 'DESACTIVADO';
    setOcupado(true);
    setFalla(undefined);
    try {
      const actualizada = await servicioUsuarios.cambiarEstado(id, nuevo);
      setDatos(actualizada);
      setAviso(nuevo === 'ACTIVO' ? 'La cuenta se reactivó.' : 'La cuenta se desactivó. La persona ya no puede iniciar sesión.');
    } catch (err) {
      setFalla(err instanceof ErrorApi ? err.message : 'No fue posible cambiar el estado.');
    } finally {
      setOcupado(false);
      setConfirmar(false);
    }
  }

  return (
    <PaginaPanel migas="Usuarios y roles" titulo={cuenta?.nombre ?? 'Cuenta del equipo'} descripcion={cuenta?.correo} referencia="RF-006 · RN-06 · RN-G6">
      {cargando ? (
        <Cargando />
      ) : error || !cuenta ? (
        <ErrorCarga mensaje={error ?? 'La cuenta no existe.'} alReintentar={recargar} />
      ) : (
        <>
          {aviso && <Alerta tipo="exito">{aviso}</Alerta>}
          {falla && <Alerta tipo="error">{falla}</Alerta>}
          <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', alignItems: 'start' }}>
            <section className="tarjeta">
              <h2>Datos de la cuenta</h2>
              <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.5rem 1.5rem', margin: 0 }}>
                <dt className="texto-suave">Nombre</dt><dd style={{ margin: 0 }}>{cuenta.nombre}</dd>
                <dt className="texto-suave">Correo</dt><dd style={{ margin: 0 }}>{cuenta.correo}</dd>
                <dt className="texto-suave">Estado</dt><dd style={{ margin: 0 }}><EtiquetaEstado estado={cuenta.estado} /></dd>
                {cuenta.bloqueadoHasta && (
                  <>
                    <dt className="texto-suave">Bloqueada hasta</dt>
                    <dd style={{ margin: 0 }}>{formatoFecha(cuenta.bloqueadoHasta)} {cuenta.bloqueadoHasta.slice(11, 16)}</dd>
                  </>
                )}
                {cuenta.roles.includes('CLIENTE') && (
                  <>
                    <dt className="texto-suave">También es</dt><dd style={{ margin: 0 }}>{NOMBRE_ROL.CLIENTE}</dd>
                  </>
                )}
              </dl>
              <hr className="acceso-separador" />
              {esPropia ? (
                <p className="texto-pequeno texto-suave">No puedes desactivar tu propia cuenta.</p>
              ) : cuenta.estado === 'DESACTIVADO' ? (
                <button type="button" className="boton boton-secundario" onClick={() => setConfirmar(true)}>Reactivar cuenta</button>
              ) : (
                <button type="button" className="boton boton-contorno" onClick={() => setConfirmar(true)}>
                  Desactivar cuenta
                </button>
              )}
              {cuenta.estado === 'BLOQUEADO' && !esPropia && (
                <button type="button" className="boton boton-secundario" style={{ marginLeft: '0.75rem' }} onClick={levantarBloqueo} disabled={ocupado}>
                  Levantar bloqueo
                </button>
              )}
            </section>

            <section className="tarjeta">
              <h2>Roles</h2>
              <p className="texto-suave texto-pequeno">Una cuenta puede tener varios roles; al iniciar sesión elige con cuál entrar.</p>
              <SelectorRoles valor={seleccion.filter((r) => ROLES_PERSONAL.includes(r))} alCambiar={setRoles} error={errorRoles} />
              <button type="button" className="boton boton-primario" onClick={guardarRoles} disabled={!cambiaron || ocupado}>
                Guardar roles
              </button>
            </section>
          </div>
          <p style={{ marginTop: '1.5rem' }}>
            <Link to="/admin/usuarios">← Volver al listado</Link>
          </p>

          <Confirmacion
            abierto={confirmar}
            titulo={cuenta.estado === 'DESACTIVADO' ? '¿Reactivar esta cuenta?' : '¿Desactivar esta cuenta?'}
            textoConfirmar={cuenta.estado === 'DESACTIVADO' ? 'Reactivar' : 'Desactivar'}
            peligro={cuenta.estado !== 'DESACTIVADO'}
            ocupado={ocupado}
            alConfirmar={cambiarEstado}
            alCancelar={() => setConfirmar(false)}
          >
            <p className="texto-suave">
              {cuenta.estado === 'DESACTIVADO'
                ? `${cuenta.nombre} podrá volver a iniciar sesión.`
                : `${cuenta.nombre} no podrá iniciar sesión y su sesión actual se cerrará. Su historial se conserva.`}
            </p>
          </Confirmacion>
        </>
      )}
    </PaginaPanel>
  );
}
