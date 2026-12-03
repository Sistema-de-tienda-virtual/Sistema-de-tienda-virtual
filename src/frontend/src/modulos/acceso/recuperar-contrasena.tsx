import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Campo } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { LayoutAcceso, MensajeAcceso } from './layout-acceso';
import { servicioAcceso } from './servicio';

/** A06 Recuperar contraseña y A07 Solicitud enviada. HU-005 (RN-05: no revela si el correo existe). */
export default function RecuperarContrasena() {
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const [respuesta, setRespuesta] = useState<{ mensaje: string; enlaceDesarrollo?: string } | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(correo.trim())) return setError('Escribe un correo válido.');
    setError(undefined);
    setEnviando(true);
    try {
      setRespuesta(await servicioAcceso.solicitarRecuperacion(correo));
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : 'No fue posible enviar la solicitud.');
    } finally {
      setEnviando(false);
    }
  }

  if (respuesta) {
    return (
      <MensajeAcceso icono="correo" titulo="Revisa tu correo">
        <p className="texto-suave">{respuesta.mensaje}</p>
        <p className="texto-pequeno texto-suave">El enlace vence en 30 minutos y solo se puede usar una vez.</p>
        {respuesta.enlaceDesarrollo && (
          <Alerta tipo="info" titulo="Entorno de desarrollo">
            No hay servidor de correo configurado. <a href={respuesta.enlaceDesarrollo}>Abrir el enlace de recuperación</a>
          </Alerta>
        )}
        <Link to="/ingresar" className="boton boton-primario">Volver a iniciar sesión</Link>
      </MensajeAcceso>
    );
  }

  return (
    <LayoutAcceso>
      <h1>Recuperar contraseña</h1>
      <p className="texto-suave">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña.</p>
      <form onSubmit={enviar} noValidate>
        <Campo etiqueta="Correo electrónico" type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} error={error} autoFocus />
        <button type="submit" className="boton boton-degradado boton-bloque" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar enlace'}
        </button>
      </form>
      <hr className="acceso-separador" />
      <Link to="/ingresar">← Volver a iniciar sesión</Link>
    </LayoutAcceso>
  );
}
