import type { SesionGuardada } from '../estado/tipos';

/**
 * Guarda la sesión en el navegador. Con «Recordar sesión» se usa localStorage
 * (sobrevive al cierre del navegador); si no, sessionStorage.
 */
const CLAVE = 'aroma-de-rosas:sesion';

export const almacenSesion = {
  leer(): SesionGuardada | null {
    const texto = localStorage.getItem(CLAVE) ?? sessionStorage.getItem(CLAVE);
    if (!texto) return null;
    try {
      return JSON.parse(texto) as SesionGuardada;
    } catch {
      return null;
    }
  },
  guardar(sesion: SesionGuardada, recordar: boolean) {
    this.borrar();
    (recordar ? localStorage : sessionStorage).setItem(CLAVE, JSON.stringify(sesion));
  },
  /** Actualiza la sesión donde ya esté guardada (por ejemplo, al cambiar de rol). */
  actualizar(sesion: SesionGuardada) {
    const almacen = localStorage.getItem(CLAVE) ? localStorage : sessionStorage;
    almacen.setItem(CLAVE, JSON.stringify(sesion));
  },
  borrar() {
    localStorage.removeItem(CLAVE);
    sessionStorage.removeItem(CLAVE);
  },
};
