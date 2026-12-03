import { api } from '../../api/cliente';
import type { UsuarioSesion } from '../../estado/tipos';

export interface RespuestaSesion {
  token: string;
  usuario: UsuarioSesion;
}

export const servicioAcceso = {
  registrar: (datos: { nombre: string; correo: string; contrasena: string; confirmacion: string }) =>
    api.post<RespuestaSesion>('/auth/registro', datos),
  iniciarSesion: (datos: { correo: string; contrasena: string }) => api.post<RespuestaSesion>('/auth/login', datos),
  cerrarSesion: () => api.post<void>('/auth/logout'),
  solicitarRecuperacion: (correo: string) =>
    api.post<{ mensaje: string; enlaceDesarrollo?: string }>('/auth/recuperar', { correo }),
  validarEnlace: (token: string) => api.get<{ valido: true }>(`/auth/recuperar/${encodeURIComponent(token)}`),
  restablecer: (datos: { token: string; contrasena: string; confirmacion: string }) =>
    api.post<{ mensaje: string }>('/auth/restablecer', datos),
  perfil: () => api.get<UsuarioSesion>('/usuarios/me'),
  actualizarPerfil: (datos: { nombre: string; correo: string }) => api.put<UsuarioSesion>('/usuarios/me', datos),
  cambiarContrasena: (datos: { actual: string; nueva: string; confirmacion: string }) =>
    api.put<{ mensaje: string }>('/usuarios/me/contrasena', datos),
};

/** RN-02, validación de apoyo en el formulario (la regla real está en el backend). */
export function problemaContrasena(valor: string): string | undefined {
  if (valor.length < 8) return 'La contraseña debe tener mínimo 8 caracteres.';
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(valor)) return 'La contraseña debe incluir al menos una letra.';
  if (!/\d/.test(valor)) return 'La contraseña debe incluir al menos un número.';
  return undefined;
}
