import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alerta, Campo } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { useSesion } from '../../estado/sesion';
import { INICIO_ROL } from '../../estado/tipos';
import { LayoutAcceso } from './layout-acceso';
import { servicioAcceso } from './servicio';

/** A01 Iniciar sesión, con A04 (credenciales inválidas) y A05 (bloqueo temporal). HU-002. */
export default function IniciarSesion() {
  const { sesion, rolActivo, iniciar } = useSesion();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const desde = (ubicacion.state as { desde?: string } | null)?.desde;

  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [recordar, setRecordar] = useState(true);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<ErrorApi | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (sesion && rolActivo) return <Navigate to={INICIO_ROL[rolActivo]} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const locales: Record<string, string> = {};
    if (!correo.trim()) locales.correo = 'El correo es obligatorio.';
    if (!contrasena) locales.contrasena = 'La contraseña es obligatoria.';
    setErrores(locales);
    setError(null);
    if (Object.keys(locales).length) return;

    setEnviando(true);
    try {
      const { token, usuario } = await servicioAcceso.iniciarSesion({ correo, contrasena });
      iniciar(token, usuario, recordar);
      if (usuario.roles.length > 1) navegar('/seleccionar-rol', { replace: true, state: { desde } });
      else navegar(desde ?? INICIO_ROL[usuario.roles[0]], { replace: true });
    } catch (err) {
      if (err instanceof ErrorApi) {
        setError(err);
        setErrores(err.porCampo());
      }
      setContrasena('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <LayoutAcceso>
      <h1>Iniciar sesión</h1>
      <p className="texto-suave">Ingresa tus credenciales para acceder al sistema.</p>

      {error?.codigo === 'CUENTA_BLOQUEADA' ? (
        <Alerta tipo="aviso" titulo="Cuenta bloqueada temporalmente">
          {error.message} También puedes <Link to="/recuperar-contrasena">recuperar tu contraseña</Link>.
        </Alerta>
      ) : error && !error.detalles.length ? (
        <Alerta tipo="error" titulo={error.codigo === 'CREDENCIALES_INVALIDAS' ? 'No pudimos iniciar sesión' : undefined}>
          {error.message}
        </Alerta>
      ) : null}

      <form onSubmit={enviar} noValidate>
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          placeholder="ejemplo@aromaderosas.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error={errores.correo}
          autoFocus
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          error={errores.contrasena}
        />
        <div className="acceso-fila">
          <label className="casilla">
            <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />
            Recordar sesión
          </label>
          <Link to="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
        </div>
        <button type="submit" className="boton boton-degradado boton-bloque" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Iniciar sesión →'}
        </button>
      </form>

      <hr className="acceso-separador" />
      <Link to="/registro" className="boton boton-contorno boton-bloque">
        + Crear una cuenta
      </Link>
      <p className="texto-pequeno texto-suave" style={{ marginTop: '1.5rem' }}>
        <Link to="/">← Volver a la tienda</Link>
      </p>
    </LayoutAcceso>
  );
}
