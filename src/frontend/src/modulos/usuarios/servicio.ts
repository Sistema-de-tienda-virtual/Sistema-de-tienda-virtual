import { api } from '../../api/cliente';
import type { Rol } from '../../estado/tipos';

export type RolPersonal = Exclude<Rol, 'CLIENTE'>;
export type EstadoCuenta = 'ACTIVO' | 'DESACTIVADO' | 'BLOQUEADO';

export interface CuentaPersonal {
  id: number;
  nombre: string;
  correo: string;
  estado: EstadoCuenta;
  bloqueadoHasta: string | null;
  roles: Rol[];
}

export const ROLES_PERSONAL: RolPersonal[] = ['EMPLEADO', 'REPARTIDOR', 'ADMINISTRADOR'];

export const servicioUsuarios = {
  listar: (filtros: { busqueda?: string; rol?: string; estado?: string }) => api.get<CuentaPersonal[]>('/admin/usuarios', filtros),
  obtener: (id: number) => api.get<CuentaPersonal>(`/admin/usuarios/${id}`),
  crear: (datos: { nombre: string; correo: string; contrasena: string; roles: RolPersonal[] }) =>
    api.post<CuentaPersonal>('/admin/usuarios', datos),
  cambiarRoles: (id: number, roles: RolPersonal[]) => api.put<CuentaPersonal>(`/admin/usuarios/${id}/roles`, { roles }),
  cambiarEstado: (id: number, estado: 'ACTIVO' | 'DESACTIVADO') => api.patch<CuentaPersonal>(`/admin/usuarios/${id}/estado`, { estado }),
};
