/**
 * Cliente HTTP común para hablar con la API. Todos los módulos lo usan:
 *
 *   const productos = await api.get<Producto[]>('/admin/productos', { busqueda: 'rosa' });
 *   await api.post('/auth/registro', datos);
 *
 * - Agrega el token de sesión en la cabecera Authorization.
 * - Convierte las respuestas de error al formato común en un `ErrorApi`.
 * - Si la sesión venció, avisa a la aplicación para mostrar A11.
 */
import { almacenSesion } from './almacen-sesion';

const BASE = import.meta.env.VITE_API_URL ?? '/api';

export interface DetalleError {
  campo: string;
  mensaje: string;
}

export class ErrorApi extends Error {
  constructor(
    public estado: number,
    public codigo: string,
    mensaje: string,
    public detalles: DetalleError[] = [],
  ) {
    super(mensaje);
    this.name = 'ErrorApi';
  }

  /** Errores por campo, listos para mostrar debajo de cada input. */
  porCampo(): Record<string, string> {
    const mapa: Record<string, string> = {};
    for (const d of this.detalles) if (!mapa[d.campo]) mapa[d.campo] = d.mensaje;
    return mapa;
  }
}

export const EVENTO_SESION_EXPIRADA = 'aroma:sesion-expirada';

type Consulta = Record<string, string | number | boolean | undefined | null>;

async function solicitar<T>(metodo: string, ruta: string, cuerpo?: unknown, consulta?: Consulta): Promise<T> {
  const url = new URL(BASE + ruta, window.location.origin);
  if (consulta) {
    for (const [clave, valor] of Object.entries(consulta)) {
      if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(clave, String(valor));
    }
  }

  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  const token = almacenSesion.leer()?.token;
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No fue posible conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
  }

  if (respuesta.status === 204) return undefined as T;
  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = datos?.error ?? datos;
    const errores = error?.erroresDeCampo ?? error?.detalles;
    const detalles: DetalleError[] = Array.isArray(errores)
      ? errores
      : errores && typeof errores === 'object'
        ? Object.entries(errores as Record<string, unknown>).map(([campo, mensaje]) => ({
          campo,
          mensaje: String(mensaje),
        }))
        : [];
    const errorApi = new ErrorApi(
      respuesta.status,
      error?.codigo ?? 'ERROR',
      error?.mensaje ?? 'Ocurrió un error inesperado. Intenta de nuevo.',
      detalles,
    );
    if (respuesta.status === 401 && token && ruta !== '/auth/login') {
      almacenSesion.borrar();
      window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA, { detail: errorApi.codigo }));
    }
    throw errorApi;
  }
  return datos as T;
}

export const api = {
  get: <T>(ruta: string, consulta?: Consulta) => solicitar<T>('GET', ruta, undefined, consulta),
  post: <T>(ruta: string, cuerpo?: unknown) => solicitar<T>('POST', ruta, cuerpo ?? {}),
  put: <T>(ruta: string, cuerpo?: unknown) => solicitar<T>('PUT', ruta, cuerpo ?? {}),
  patch: <T>(ruta: string, cuerpo?: unknown) => solicitar<T>('PATCH', ruta, cuerpo ?? {}),
  delete: <T>(ruta: string) => solicitar<T>('DELETE', ruta),
};
