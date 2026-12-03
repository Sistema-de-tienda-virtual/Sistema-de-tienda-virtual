import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alerta, Campo, Cargando } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { LayoutAcceso, MensajeAcceso } from './layout-acceso';
import { problemaContrasena, servicioAcceso } from './servicio';

type Estado = 'validando' | 'formulario' | 'invalido' | 'listo';

/** A08 Nueva contraseña y A09 Enlace inválido o vencido. HU-005 (RN-34, RN-35). */
export default function NuevaContrasena() {
  const [parametros] = useSearchParams();
  const token = parametros.get('token') ?? '';
  const [estado, setEstado] = useState<Estado>('validando');
  const [datos, setDatos] = useState({ contrasena: '', confirmacion: '' });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!/^[a-f0-9]{64}$/.test(token)) return setEstado('invalido');
    servicioAcceso
      .validarEnlace(token)
      .then(() => setEstado('formulario'))
      .catch(() => setEstado('invalido'));
  }, [token]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const locales: Record<string, string> = {};
    const problema = problemaContrasena(datos.contrasena);
    if (problema) locales.contrasena = problema;
    if (datos.confirmacion !== datos.contrasena) locales.confirmacion = 'Las contraseñas no coinciden.';
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setEnviando(true);
    try {
      await servicioAcceso.restablecer({ token, ...datos });
      setEstado('listo');
    } catch (err) {
      if (err instanceof ErrorApi && err.codigo === 'ENLACE_INVALIDO') setEstado('invalido');
      else if (err instanceof ErrorApi) {
        setErrores(err.porCampo());
        setError(err.message);
      }
    } finally {
      setEnviando(false);
    }
  }

  if (estado === 'validando') return <MensajeAcceso icono="espera" titulo="Verificando el enlace"><Cargando /></MensajeAcceso>;

  if (estado === 'invalido') {
    return (
      <MensajeAcceso icono="alerta" titulo="El enlace no es válido">
        <p className="texto-suave">El enlace de recuperación venció o ya se usó. Los enlaces duran 30 minutos y sirven una sola vez.</p>
        <Link to="/recuperar-contrasena" className="boton boton-primario">Solicitar un enlace nuevo</Link>
      </MensajeAcceso>
    );
  }

  if (estado === 'listo') {
    return (
      <MensajeAcceso icono="check" titulo="Contraseña actualizada">
        <p className="texto-suave">Ya puedes iniciar sesión con tu nueva contraseña.</p>
        <Link to="/ingresar" className="boton boton-primario">Iniciar sesión</Link>
      </MensajeAcceso>
    );
  }

  return (
    <LayoutAcceso>
      <h1>Nueva contraseña</h1>
      <p className="texto-suave">Crea una contraseña nueva para tu cuenta.</p>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <form onSubmit={enviar} noValidate>
        <Campo
          etiqueta="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          value={datos.contrasena}
          onChange={(e) => setDatos((d) => ({ ...d, contrasena: e.target.value }))}
          error={errores.contrasena}
          ayuda="Mínimo 8 caracteres, una letra y un número."
          autoFocus
        />
        <Campo
          etiqueta="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          value={datos.confirmacion}
          onChange={(e) => setDatos((d) => ({ ...d, confirmacion: e.target.value }))}
          error={errores.confirmacion}
        />
        <button type="submit" className="boton boton-degradado boton-bloque" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </LayoutAcceso>
  );
}
