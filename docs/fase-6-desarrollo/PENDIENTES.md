# Pendientes de la responsabilidad 4.4

## Integración y contrato

- El frontend modular de `main` autentica en `/api/auth/login` con token y usuario; el backend Java incorporado expone `/api/auth/session` con cookie y otra respuesta. Además, Vite dirige hoy `/api` al backend Node en `localhost:3000`, mientras que el Java local usa `localhost:8080`. No se cambió autenticación ni proxy para evitar romper otros módulos. Acordar contrato y enrutamiento con el equipo antes de declarar completa la integración de extremo a extremo.
- Integrar `InventarioService.descontarParaPedido` con el checkout Node cuando esté disponible el contrato y el backend correspondiente. No se modifica carrito ni checkout.
- La escritura de pagos pendientes depende de la migración `03-migracion-pagos.sql`. No hay simulador conectado y el sistema no aprueba automáticamente pagos.

## Datos y operación

- Ninguna migración fue ejecutada. Revisar el esquema y solicitar aprobación antes de aplicar las migraciones documentadas.
- Las pruebas que escriben en MySQL no se ejecutaron. La validación de esta integración se limitó a compilación y pruebas backend unitarias/MVC que no escriben en la base.
- Las pruebas de navegador y la compilación frontend siguen pendientes porque el `node_modules` local no contiene `react-router-dom`, aunque está declarado en `package.json` y lockfile. No se instalaron dependencias.

## Pantallas y referencias

- Las pantallas conectadas y su estado individual están en [MATRIZ-PANTALLAS.md](MATRIZ-PANTALLAS.md). Figma no se comparó; se revisaron únicamente las especificaciones Markdown disponibles.
- Las vistas de empleado disponibles cubren resumen, consulta de productos y movimientos, y registro de merma. No existe en el esquema una asignación de tareas de preparación a empleados.
- Las pantallas de pago P01, P05, AD71 y AD72 están integradas. P02–P04 y checkout/simulador no se implementan en esta responsabilidad.
- La correspondencia de algunos identificadores de ranking y pedidos por estado no está confirmada en la especificación oficial; la matriz lo señala.

## Evidencia de validación

- Compilación Maven offline (`test-compile`): pasó.
- Pruebas backend unitarias/MVC: 24 pasaron; 0 fallos, 0 errores, 0 omitidas.
- Compilación frontend: bloqueada por `react-router-dom` ausente del `node_modules` disponible.
- No se ejecutaron migraciones, SQL de escritura ni pruebas con MySQL.
