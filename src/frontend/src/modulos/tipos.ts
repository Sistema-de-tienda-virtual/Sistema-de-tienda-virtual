import type { RouteObject } from 'react-router-dom';

/**
 * Cada módulo del frontend exporta sus rutas agrupadas por zona. La aplicación
 * (src/rutas.tsx) las monta dentro del layout y la protección que corresponde,
 * así cada integrante solo toca los archivos de su propio módulo.
 *
 * Las rutas de `admin`, `empleado` y `repartidor` son relativas a su prefijo
 * (por ejemplo `productos/nuevo` queda en `/admin/productos/nuevo`).
 */
export interface RutasModulo {
  /** Pantallas sueltas sin layout (acceso: A01 a A11). */
  publicas?: RouteObject[];
  /** Tienda visible para visitantes y clientes (con LayoutTienda). */
  tienda?: RouteObject[];
  /** Tienda que exige sesión con rol CLIENTE (con LayoutTienda). */
  cliente?: RouteObject[];
  /** Pantallas para cualquier usuario con sesión (perfil). */
  sesion?: RouteObject[];
  /** Panel del administrador, bajo /admin. */
  admin?: RouteObject[];
  /** Panel del empleado, bajo /empleado. */
  empleado?: RouteObject[];
  /** Panel del repartidor, bajo /repartidor. */
  repartidor?: RouteObject[];
}
