import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { almacenSesion } from '../api/almacen-sesion';
import type { Rol, SesionGuardada, UsuarioSesion } from './tipos';

interface ContextoSesion {
  sesion: SesionGuardada | null;
  usuario: UsuarioSesion | null;
  rolActivo: Rol | null;
  /** Guarda la sesión que devuelve POST /api/auth/login. */
  iniciar: (token: string, usuario: UsuarioSesion, recordar: boolean) => void;
  elegirRol: (rol: Rol) => void;
  actualizarUsuario: (usuario: UsuarioSesion) => void;
  /** Borra la sesión local. El cierre en el servidor lo hace el módulo acceso. */
  terminar: () => void;
}

const Contexto = createContext<ContextoSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<SesionGuardada | null>(() => almacenSesion.leer());

  // Si el cliente HTTP borra la sesión (token vencido), se refleja aquí.
  useEffect(() => {
    const sincronizar = () => setSesion(almacenSesion.leer());
    window.addEventListener('aroma:sesion-expirada', sincronizar);
    window.addEventListener('storage', sincronizar);
    return () => {
      window.removeEventListener('aroma:sesion-expirada', sincronizar);
      window.removeEventListener('storage', sincronizar);
    };
  }, []);

  const iniciar = useCallback((token: string, usuario: UsuarioSesion, recordar: boolean) => {
    const nueva: SesionGuardada = {
      token,
      usuario,
      rolActivo: usuario.roles.length === 1 ? usuario.roles[0] : null,
    };
    almacenSesion.guardar(nueva, recordar);
    setSesion(nueva);
  }, []);

  const elegirRol = useCallback((rol: Rol) => {
    setSesion((actual) => {
      if (!actual || !actual.usuario.roles.includes(rol)) return actual;
      const nueva = { ...actual, rolActivo: rol };
      almacenSesion.actualizar(nueva);
      return nueva;
    });
  }, []);

  const actualizarUsuario = useCallback((usuario: UsuarioSesion) => {
    setSesion((actual) => {
      if (!actual) return actual;
      const rolActivo = actual.rolActivo && usuario.roles.includes(actual.rolActivo) ? actual.rolActivo : null;
      const nueva = { ...actual, usuario, rolActivo };
      almacenSesion.actualizar(nueva);
      return nueva;
    });
  }, []);

  const terminar = useCallback(() => {
    almacenSesion.borrar();
    setSesion(null);
  }, []);

  const valor = useMemo<ContextoSesion>(
    () => ({
      sesion,
      usuario: sesion?.usuario ?? null,
      rolActivo: sesion?.rolActivo ?? null,
      iniciar,
      elegirRol,
      actualizarUsuario,
      terminar,
    }),
    [sesion, iniciar, elegirRol, actualizarUsuario, terminar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSesion() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useSesion debe usarse dentro de <ProveedorSesion>');
  return contexto;
}
