import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alerta, Campo } from '../../componentes';
import { ErrorApi } from '../../api/cliente';
import { PaginaPanel } from '../../layouts/layout-panel';
import { problemaContrasena } from '../acceso/servicio';
import { SelectorRoles } from './selector-roles';
import { servicioUsuarios, type RolPersonal } from './servicio';

/** AD51 Crear cuenta del equipo y AD54 Correo duplicado. HU-006. */
export default function CrearUsuario() {
  const navegar = useNavigate();
  const [datos, setDatos] = useState({ nombre: '', correo: '', contrasena: '' });
  const [roles, setRoles] = useState<RolPersonal[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const locales: Record<string, string> = {};
    if (!datos.nombre.trim()) locales.nombre = 'El nombre es obligatorio.';
    if (!/^\S+@\S+\.\S+$/.test(datos.correo.trim())) locales.correo = 'El correo no tiene un formato válido.';
    const problema = problemaContrasena(datos.contrasena);
    if (problema) locales.contrasena = problema;
    if (!roles.length) locales.roles = 'Selecciona al menos un rol.';
    setErrores(locales);
    setError(undefined);
    if (Object.keys(locales).length) return;

    setGuardando(true);
    try {
      const cuenta = await servicioUsuarios.crear({ ...datos, roles });
      navegar(`/admin/usuarios/${cuenta.id}`, { state: { aviso: `La cuenta de ${cuenta.nombre} se creó correctamente.` } });
    } catch (err) {
      if (err instanceof ErrorApi) {
        setErrores(err.porCampo());
        setError(err.codigo === 'CONFLICTO' ? 'Ya existe una cuenta con ese correo. Usa otro correo o edita la cuenta existente.' : err.message);
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <PaginaPanel migas="Usuarios y roles" titulo="Crear cuenta del equipo" descripcion="Los campos con * son obligatorios." referencia="RF-006 · RN-02">
      <form onSubmit={guardar} noValidate>
        <section className="tarjeta">
          {error && <Alerta tipo="error" titulo="No se pudo crear la cuenta">{error}</Alerta>}
          <Campo etiqueta="Nombre completo *" value={datos.nombre} maxLength={120} onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))} error={errores.nombre} autoFocus />
          <Campo etiqueta="Correo electrónico *" type="email" value={datos.correo} maxLength={180} onChange={(e) => setDatos((d) => ({ ...d, correo: e.target.value }))} error={errores.correo} />
          <Campo
            etiqueta="Contraseña inicial *"
            type="password"
            autoComplete="new-password"
            value={datos.contrasena}
            onChange={(e) => setDatos((d) => ({ ...d, contrasena: e.target.value }))}
            error={errores.contrasena}
            ayuda="Mínimo 8 caracteres, una letra y un número."
            style={{ maxWidth: 420 }}
          />
          <SelectorRoles valor={roles} alCambiar={setRoles} error={errores.roles} />
        </section>
        <div className="acciones-form">
          <Link to="/admin/usuarios" className="boton boton-secundario">Cancelar</Link>
          <button type="submit" className="boton boton-primario" disabled={guardando}>
            {guardando ? 'Creando…' : 'Crear cuenta'}
          </button>
        </div>
      </form>
    </PaginaPanel>
  );
}
