/** Registro de los módulos del frontend. Ver tipos.ts. */
import type { RutasModulo } from './tipos';
import acceso from './acceso/rutas';
import usuarios from './usuarios/rutas';
import catalogoAdmin from './catalogo-admin/rutas';
import catalogo from './catalogo/rutas';
import inicio from './inicio/rutas';
import carrito from './carrito/rutas';
import promociones from './promociones/rutas';
import pedidos from './pedidos/rutas';
import entregas from './entregas/rutas';
import inventario from './inventario/rutas';
import pagos from './pagos/rutas';
import reportes from './reportes/rutas';

export const modulos: RutasModulo[] = [
  acceso,
  usuarios,
  catalogoAdmin,
  inicio,
  catalogo,
  carrito,
  promociones,
  pedidos,
  entregas,
  inventario,
  pagos,
  reportes,
];
