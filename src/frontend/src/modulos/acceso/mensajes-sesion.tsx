import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useSesion } from '../../estado/sesion';
import { INICIO_ROL } from '../../estado/tipos';
import { MensajeAcceso } from './layout-acceso';
import { servicioAcceso } from './servicio';

/** A10 Sin autorización. */
export function SinAutorizacion() {
  const { rolActivo, usuario } = useSesion();
  return (
    <MensajeAcceso icono="candado" titulo="No tienes acceso a esta sección">
      <p className="texto-suave">Tu rol actual no tiene permiso para ver esta pantalla.</p>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to={rolActivo ? INICIO_ROL[rolActivo] : '/'} className="boton boton-primario">Ir a mi inicio</Link>
        {usuario && usuario.roles.length > 1 && <Link to="/seleccionar-rol" className="boton boton-secundario">Cambiar de rol</Link>}
      </div>
    </MensajeAcceso>
  );
}

/** A11 Sesión expirada. */
export function SesionExpirada() {
  return (
    <MensajeAcceso icono="reloj" titulo="Tu sesión expiró">
      <p className="texto-suave">Por seguridad cerramos tu sesión. Inicia sesión de nuevo para continuar.</p>
      <Link to="/ingresar" className="boton boton-primario">Iniciar sesión</Link>
    </MensajeAcceso>
  );
}

/** AD81 Confirmar cierre de sesión. HU-003: el token se invalida en el servidor (RN-32). */
export function CerrarSesion() {
  const { sesion, rolActivo, terminar } = useSesion();
  const navegar = useNavigate();
  const [cerrando, setCerrando] = useState(false);

  // Si se entra sin sesión se va al login; mientras se cierra, la redirección la hace confirmar().
  if (!sesion && !cerrando) return <Navigate to="/ingresar" replace />;

  async function confirmar() {
    setCerrando(true);
    try {
      await servicioAcceso.cerrarSesion();
    } catch {
      // Aunque el servidor no responda, la sesión local se cierra igual.
    }
    terminar();
    navegar('/ingresar', { replace: true });
  }

  return (
    <MensajeAcceso icono="salir" titulo="¿Cerrar sesión?">
      <p className="texto-suave">Tendrás que ingresar de nuevo tu correo y contraseña para volver a entrar.</p>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="boton boton-secundario" onClick={() => navegar(-1)} disabled={cerrando}>
          Cancelar
        </button>
        <button type="button" className="boton boton-primario" onClick={confirmar} disabled={cerrando}>
          {cerrando ? 'Cerrando…' : 'Cerrar sesión'}
        </button>
      </div>
      {!rolActivo && <p className="texto-pequeno texto-suave" style={{ marginTop: '1rem' }}>Aún no elegiste un rol.</p>}
    </MensajeAcceso>
  );
}
