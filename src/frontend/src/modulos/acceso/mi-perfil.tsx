import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Campo, Cargando, ErrorCarga } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { useSesion } from '../../estado/sesion';
import { NOMBRE_ROL, type UsuarioSesion } from '../../estado/tipos';
import { useCarga } from '../../utilidades/use-carga';
import { problemaContrasena, servicioAcceso } from './servicio';

/** AD80 / R08 Mi perfil. HU-004 (RN-33) y cambio de contraseña. */
export default function MiPerfil() {
  const { rolActivo, actualizarUsuario } = useSesion();
  const { datos: perfil, cargando, error, recargar } = useCarga(() => servicioAcceso.perfil(), []);

  const contenido = cargando ? (
    <Cargando />
  ) : error || !perfil ? (
    <ErrorCarga mensaje={error ?? 'No fue posible cargar tu perfil.'} alReintentar={recargar} />
  ) : (
    <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', alignItems: 'start' }}>
      <DatosPersonales
        inicial={perfil}
        alGuardar={(u) => actualizarUsuario(u)}
      />
      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <section className="tarjeta">
          <h2>Mis roles</h2>
          <p className="texto-suave">
            {perfil.roles.map((r) => NOMBRE_ROL[r]).join(', ')}
            {rolActivo && ` · Ingresaste como ${NOMBRE_ROL[rolActivo].toLowerCase()}.`}
          </p>
          {perfil.roles.length > 1 && (
            <Link to="/seleccionar-rol" className="boton boton-secundario">Cambiar de rol</Link>
          )}
        </section>
        <CambioContrasena />
      </div>
    </div>
  );

  if (rolActivo && rolActivo !== 'CLIENTE') {
    return (
      <PaginaPanel migas="Mi perfil" titulo="Mi perfil" descripcion="Consulta y actualiza los datos de tu cuenta." referencia="RF-004 · RN-33">
        {contenido}
      </PaginaPanel>
    );
  }
  return (
    <>
      <h1>Mi perfil</h1>
      <p className="texto-suave">Consulta y actualiza los datos de tu cuenta.</p>
      {contenido}
    </>
  );
}

function DatosPersonales({ inicial, alGuardar }: { inicial: { nombre: string; correo: string }; alGuardar: (u: UsuarioSesion) => void }) {
  const [datos, setDatos] = useState({ nombre: inicial.nombre, correo: inicial.correo });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<ReactNode>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const locales: Record<string, string> = {};
    if (!datos.nombre.trim()) locales.nombre = 'El nombre es obligatorio.';
    if (!/^\S+@\S+\.\S+$/.test(datos.correo.trim())) locales.correo = 'El correo no tiene un formato válido.';
    setErrores(locales);
    setMensaje(null);
    if (Object.keys(locales).length) return;
    setGuardando(true);
    try {
      const usuario = await servicioAcceso.actualizarPerfil(datos);
      alGuardar(usuario);
      setDatos({ nombre: usuario.nombre, correo: usuario.correo });
      setMensaje(<Alerta tipo="exito" titulo="Cambios guardados">Tus datos se actualizaron correctamente.</Alerta>);
    } catch (err) {
      if (err instanceof ErrorApi) {
        setErrores(err.porCampo());
        if (!err.detalles.length) setMensaje(<Alerta tipo="error">{err.message}</Alerta>);
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="tarjeta" onSubmit={guardar} noValidate>
      <h2>Datos personales</h2>
      {mensaje}
      <Campo etiqueta="Nombre completo *" value={datos.nombre} maxLength={120} onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))} error={errores.nombre} />
      <Campo etiqueta="Correo electrónico *" type="email" value={datos.correo} maxLength={180} onChange={(e) => setDatos((d) => ({ ...d, correo: e.target.value }))} error={errores.correo} />
      <button type="submit" className="boton boton-primario" disabled={guardando}>
        {guardando ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  );
}

function CambioContrasena() {
  const vacio = { actual: '', nueva: '', confirmacion: '' };
  const [datos, setDatos] = useState(vacio);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [exito, setExito] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo: keyof typeof vacio) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos((d) => ({ ...d, [campo]: e.target.value }));

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const locales: Record<string, string> = {};
    if (!datos.actual) locales.actual = 'Escribe tu contraseña actual.';
    const problema = problemaContrasena(datos.nueva);
    if (problema) locales.nueva = problema;
    if (datos.confirmacion !== datos.nueva) locales.confirmacion = 'Las contraseñas no coinciden.';
    setErrores(locales);
    setExito(false);
    if (Object.keys(locales).length) return;
    setGuardando(true);
    try {
      await servicioAcceso.cambiarContrasena(datos);
      setDatos(vacio);
      setExito(true);
    } catch (err) {
      if (err instanceof ErrorApi) setErrores(err.porCampo());
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="tarjeta" onSubmit={guardar} noValidate>
      <h2>Cambiar contraseña</h2>
      {exito && <Alerta tipo="exito" titulo="Contraseña actualizada" />}
      <Campo etiqueta="Contraseña actual" type="password" autoComplete="current-password" value={datos.actual} onChange={cambiar('actual')} error={errores.actual} />
      <Campo etiqueta="Nueva contraseña" type="password" autoComplete="new-password" value={datos.nueva} onChange={cambiar('nueva')} error={errores.nueva} ayuda="Mínimo 8 caracteres, una letra y un número." />
      <Campo etiqueta="Confirmar contraseña" type="password" autoComplete="new-password" value={datos.confirmacion} onChange={cambiar('confirmacion')} error={errores.confirmacion} />
      <button type="submit" className="boton boton-secundario" disabled={guardando}>
        {guardando ? 'Guardando…' : 'Cambiar contraseña'}
      </button>
    </form>
  );
}
