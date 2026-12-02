import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alerta, Campo } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { useSesion } from '../../estado/sesion';
import { LayoutAcceso } from './layout-acceso';
import { problemaContrasena, servicioAcceso } from './servicio';

/** A03 Crear cuenta. HU-001 (RN-01 a RN-04). La cuenta nace con rol Cliente. */
export default function CrearCuenta() {
  const { iniciar } = useSesion();
  const navegar = useNavigate();
  const [datos, setDatos] = useState({ nombre: '', correo: '', contrasena: '', confirmacion: '' });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos((d) => ({ ...d, [campo]: e.target.value }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const locales: Record<string, string> = {};
    if (!datos.nombre.trim()) locales.nombre = 'El nombre es obligatorio.';
    if (!/^\S+@\S+\.\S+$/.test(datos.correo.trim())) locales.correo = 'El correo no tiene un formato válido.';
    const problema = problemaContrasena(datos.contrasena);
    if (problema) locales.contrasena = problema;
    if (datos.confirmacion !== datos.contrasena) locales.confirmacion = 'Las contraseñas no coinciden.';
    setErrores(locales);
    setError(null);
    if (Object.keys(locales).length) return;

    setEnviando(true);
    try {
      const { token, usuario } = await servicioAcceso.registrar(datos);
      iniciar(token, usuario, false);
      navegar('/', { replace: true, state: { bienvenida: true } });
    } catch (err) {
      if (err instanceof ErrorApi) {
        setErrores(err.porCampo());
        setError(err.message);
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <LayoutAcceso>
      <h1>Crear cuenta</h1>
      <p className="texto-suave">Regístrate para comprar y seguir tus pedidos. Los campos con * son obligatorios.</p>
      {error && <Alerta tipo="error">{error}</Alerta>}
      <form onSubmit={enviar} noValidate>
        <Campo etiqueta="Nombre completo *" autoComplete="name" value={datos.nombre} onChange={cambiar('nombre')} error={errores.nombre} maxLength={120} autoFocus />
        <Campo etiqueta="Correo electrónico *" type="email" autoComplete="email" value={datos.correo} onChange={cambiar('correo')} error={errores.correo} maxLength={180} />
        <Campo
          etiqueta="Contraseña *"
          type="password"
          autoComplete="new-password"
          value={datos.contrasena}
          onChange={cambiar('contrasena')}
          error={errores.contrasena}
          ayuda="Mínimo 8 caracteres, una letra y un número."
        />
        <Campo etiqueta="Confirmar contraseña *" type="password" autoComplete="new-password" value={datos.confirmacion} onChange={cambiar('confirmacion')} error={errores.confirmacion} />
        <button type="submit" className="boton boton-degradado boton-bloque" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>
      <hr className="acceso-separador" />
      <p className="texto-suave">
        ¿Ya tienes una cuenta? <Link to="/ingresar">Inicia sesión</Link>
      </p>
    </LayoutAcceso>
  );
}
