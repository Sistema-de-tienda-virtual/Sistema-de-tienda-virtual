/**
 * Registro de módulos de la API. Cada módulo exporta un Router de Express cuyas
 * rutas ya incluyen su prefijo (por ejemplo '/admin/productos'), y aquí se
 * montan todos bajo /api.
 *
 * Regla: dentro de un módulo no usar `router.use(autenticar)` sin ruta, porque
 * todos comparten el mismo prefijo /api y afectaría a los demás módulos.
 * La autenticación se pone en cada ruta o en un sub-router con prefijo propio.
 *
 * | Módulo          | Responsable del plan Fase 6        |
 * | --------------- | ---------------------------------- |
 * | acceso          | 4.1 base, acceso y usuarios        |
 * | usuarios        | 4.1 base, acceso y usuarios        |
 * | catalogo-admin  | 4.1 catálogo administrativo        |
 * | catalogo        | 4.2 catálogo público y búsqueda    |
 * | carrito         | 4.2 carrito                        |
 * | promociones     | 4.2 promociones                    |
 * | pedidos         | 4.3 checkout y pedidos             |
 * | entregas        | 4.3 entregas del repartidor        |
 * | inventario      | 4.4 inventario                     |
 * | pagos           | 4.4 pagos                          |
 * | reportes        | 4.4 reportes y resumen             |
 */
import acceso from './acceso/rutas.js';
import usuarios from './usuarios/rutas.js';
import catalogoAdmin from './catalogo-admin/rutas.js';
import catalogo from './catalogo/rutas.js';
import carrito from './carrito/rutas.js';
import promociones from './promociones/rutas.js';
import pedidos from './pedidos/rutas.js';
import entregas from './entregas/rutas.js';
import inventario from './inventario/rutas.js';
import pagos from './pagos/rutas.js';
import reportes from './reportes/rutas.js';

const modulos = [
  acceso,
  usuarios,
  catalogoAdmin,
  catalogo,
  carrito,
  promociones,
  pedidos,
  entregas,
  inventario,
  pagos,
  reportes,
];

export function registrarModulos(api) {
  for (const router of modulos) api.use(router);
}
