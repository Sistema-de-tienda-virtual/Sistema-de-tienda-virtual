# Inventario — responsabilidad 4.4

## Implementado

- Listado real con filtros AVAILABLE/LOW/EMPTY, búsqueda y paginación; detalle y movimientos persistidos.
- HU-037: entrada positiva con motivo opcional, actor de sesión, bloqueo y actualización/movimiento en una transacción.
- HU-040: merma con motivo requerido, actor autorizado, bloqueo pesimista y rechazo si el saldo no alcanza.
- HU-038: InventarioService.descontarParaPedido(idPedido, idUsuario, cantidadesPorProducto) valida y bloquea filas en orden, comprueba todos los saldos y registra movimientos VENTA dentro de la transacción del llamador.
- Lectura y escritura respetan permisos. No se recibe idUsuario como autoridad del navegador.

## Límites

- No se crea inventario automáticamente cuando falta la fila del producto.
- El esquema no persiste saldo anterior/posterior ni clave de idempotencia; no se inventan snapshots históricos.
- Checkout no está en el backend Java incorporado y no llama descontarParaPedido; integración bloqueada por contrato/dependencia del equipo.
- La UI está enlazada a rutas modulares de main, pero Vite hoy envía /api al backend Node, no a Java. El contrato de sesión también difiere.
- Las escrituras de inventario no se probaron contra MySQL en esta entrega.
- No se comparó diseño con Figma; ver matriz.
