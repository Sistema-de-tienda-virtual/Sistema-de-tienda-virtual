export type Rol = 'ADMINISTRADOR' | 'CLIENTE' | 'EMPLEADO' | 'REPARTIDOR';

export interface UsuarioSesion {
  id: number;
  nombre: string;
  correo: string;
  roles: Rol[];
}

export interface SesionGuardada {
  token: string;
  usuario: UsuarioSesion;
  /** Rol con el que entró (A02). Una cuenta puede tener varios. */
  rolActivo: Rol | null;
}

export const NOMBRE_ROL: Record<Rol, string> = {
  ADMINISTRADOR: 'Administrador',
  CLIENTE: 'Cliente',
  EMPLEADO: 'Empleado',
  REPARTIDOR: 'Repartidor',
};

/** Pantalla de inicio de cada rol después de iniciar sesión. */
export const INICIO_ROL: Record<Rol, string> = {
  ADMINISTRADOR: '/admin',
  CLIENTE: '/',
  EMPLEADO: '/empleado',
  REPARTIDOR: '/repartidor',
};
