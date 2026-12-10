/**
 * Flujos de la prueba de humo. Cada módulo agrega su archivo y lo registra aquí.
 * Un flujo es [nombre, [[descripción, async ({ pedir, assert, contexto, pool }) => {...}], ...]].
 */
import base from './base.js';
import acceso from './acceso.js';
import usuarios from './usuarios.js';
import catalogoAdmin from './catalogo-admin.js';
import pedidos from './pedidos.js';
import pedidosAdmin from './pedidos-admin.js';
import pedidosEstado from './pedidos-estado.js';
import pedidosRepartidor from './pedidos-repartidor.js';
import pedidosCliente from './pedidos-cliente.js';
import pedidosConfiguracion from './pedidos-configuracion.js';
import pedidosCheckout from './pedidos-checkout.js';
import entregas from './entregas.js';
import inventarioPagosReportes from './inventario-pagos-reportes.js';
export const flujos = [base, acceso, usuarios, catalogoAdmin, pedidos, pedidosAdmin, pedidosEstado, pedidosRepartidor, entregas, pedidosCliente, pedidosConfiguracion, pedidosCheckout, inventarioPagosReportes];
