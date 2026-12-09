# Carrito de compras

Responsable: Ivan Andrés Cortes Olaya. Historias HU-019, HU-020, HU-021 y HU-022.
El módulo usa Express, Zod, MySQL y el JWT oficial de Sprint 0.

## Contrato HTTP

| Método y ruta                   | Entrada JSON                           | Respuesta                                                                           |
| ------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /api/carrito`              | —                                      | `200` con la vista actual. Si todavía no hay carrito, devuelve la vista vacía.      |
| `POST /api/carrito/items`       | `{ "productoId": "2", "cantidad": 1 }` | `200` con el carrito recalculado. Suma sobre la línea existente del mismo producto. |
| `PUT /api/carrito/items/:id`    | `{ "cantidad": 3 }`                    | `200` con el carrito recalculado. Reemplaza la cantidad por un valor absoluto.      |
| `DELETE /api/carrito/items/:id` | —                                      | `200` con el carrito recalculado, incluso cuando se elimina la última línea.        |

Cada respuesta contiene `items`, `cantidadTotal`, `subtotal`, `descuentoTotal`, `total` y
`puedeConfirmar`. Cada línea contiene `id`, `productoId`, `nombre`, `cantidad`, `stockDisponible`,
`disponibilidad`, `imagenUrl`, `precioUnitario`, `precioUnitarioVigente`, `subtotalBruto`,
`descuento`, `subtotalNeto` y `promocion`. La promoción es nula o contiene
`{ id, descripcion, porcentaje }`. El inventario ausente se representa con `stockDisponible: null`.
Los importes, porcentajes e identificadores se publican como cadenas. El navegador presenta los
valores recibidos en COP.

Los IDs son enteros canónicos positivos hasta el máximo de `BIGINT UNSIGNED`. Se validan sin
convertirlos a `Number`. Las cantidades son enteros hasta 2147483647. Para POST, el mínimo es 1.
Para PUT, **cero elimina la línea**, de acuerdo con HU-020 CA-3 y RN-11; la interfaz pide
confirmación antes de enviar cero. La respuesta devuelve la vista recalculada sin esa línea.

| HTTP  | Cuándo                                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------- |
| `400` | Datos, campos, parámetros o identificadores inválidos.                                                                    |
| `401` | JWT ausente, inválido, expirado, revocado, usuario desactivado o ID de sesión inseguro.                                   |
| `403` | El usuario no dispone del rol CLIENTE.                                                                                    |
| `404` | Producto inexistente o inactivo en una escritura positiva, o línea inexistente o ajena.                                   |
| `409` | Inventario ausente, stock insuficiente, bloqueo en espera agotada o conflicto.                                            |
| `503` | MySQL no disponible o resultado de una operación de conexión incierto. Actualizar la vista antes de repetir una mutación. |

Usa `Cache-Control: no-store` y el sobre común `{ error: { codigo, mensaje, detalles? } }`.

## Sesión, exactitud y transacciones

`autenticar` y `requerirRol(ROLES.CLIENTE)` son oficiales. El propietario se deriva de
`req.usuario.id`, y el SQL restringe lecturas y escrituras a ese propietario. El token no recibe
un ID desde el cuerpo o la URL para decidir la propiedad. La API acepta al usuario multirrol
que incluye CLIENTE. La interfaz requiere que CLIENTE sea el rol activo. El JWT común convierte
`sub` a `Number`. El carrito rechaza el resultado si no es un entero seguro positivo o si su
representación canónica difiere del `sub` firmado. Soportar usuarios fuera de ese rango requiere
un acuerdo sobre autenticación común.

Cada escritura toma una conexión del pool oficial y obtiene
`GET_LOCK(SHA2(CONCAT('aroma-carrito:', DATABASE(), ':', idUsuario), 256), 3)` antes de iniciar su
transacción. Mantiene esa conexión hasta validar stock, mutar, calcular el resumen, confirmar o
revertir, y liberar el bloqueo. Desecha la conexión si no puede confiar en el resultado del commit,
rollback o desbloqueo. Las claves únicas protegen la cabecera por usuario y la línea por producto.
Un GET vacío no crea cabecera. Agregar o modificar valida stock, sin reservarlo ni descontarlo.

Para el futuro checkout, tomar el mismo bloqueo antes de leer o vaciar el carrito, en la misma
conexión y transacción que procesa la compra. Acordar con inventario cómo bloquear y revalidar las
filas por orden estable, y revalidar precios, promociones y existencias al confirmar el pedido.
`puedeConfirmar` indica que hay líneas disponibles en la lectura actual.

Los `DECIMAL` se proyectan como texto dentro del SQL del módulo. Se calcula en centavos con
`BigInt`. El neto unitario se redondea al centavo superior en empate antes de multiplicar por
cantidad. La vigencia comercial es inclusiva en `America/Bogota`. La política provisional aplica
una sola promoción activa por producto, la de mayor porcentaje y luego menor ID para desempatar.
Importes, redondeo y prioridad requieren ratificación comercial. La administración de promociones
pertenece a HU-014.

## Pruebas y repetición local

Desde `src/backend`, ejecutar `npm.cmd test`. Para MySQL real emplear la instancia aislada
en 3312 con TLS. Definir `CATALOGO_MYSQL_UUID` con el UUID de esa instancia y
`CATALOGO_DEMO_FILE` con la ruta al archivo demo local para la prueba de catálogo. Mantener
los valores de conexión fuera de Git.

```powershell
node --require=../../../floristeria-integracion-local/backend-local.cjs --test --test-concurrency=1 pruebas/integracion/catalogo-mysql.test.js pruebas/integracion/carrito-mysql.test.js
& ../../../floristeria-integracion-local/humo-catalogo.ps1
node --require=../../../floristeria-integracion-local/backend-local.cjs ../../../floristeria-integracion-local/rendimiento-carrito.mjs
```

Las escrituras de validación requieren comprobar UUID, esquema, cuenta, puerto y TLS. Se usan datos
de prueba con limpieza. El rendimiento usa 50 cuentas distintas, autenticadas por el endpoint
oficial. La evidencia local se escribe en `floristeria-integracion-local/rendimiento-carrito.json`.

## Matriz de historias

| Historia | Implementación y validación                                                                       | Aceptación definitiva                                        |
| -------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| HU-007   | Listado activo, orden, precio, estados de inventario. API y MySQL.                                | Fotografías reales y revisión visual.                        |
| HU-008   | Detalle, ocasiones, disponibilidad y acción desde el detalle. API, MySQL y DOM.                   | Fotografías reales y revisión visual.                        |
| HU-015   | Nombre parcial y literal, collation y debounce. API, MySQL y DOM.                                 | Revisión del módulo.                                         |
| HU-016   | Categoría, ocasión, intersección y URL. API, MySQL y DOM.                                         | Ratificar DTO o rutas públicas para referentes.              |
| HU-019   | Agregar, acumular, comprobar stock y persistir tras reingreso. JWT y MySQL.                       | Revisión visual y del módulo.                                |
| HU-020   | PUT absoluto, stock actual y cero con confirmación. Prueba MySQL elimina la línea con cantidad cero. | Revisión del recorrido visual y del módulo.                   |
| HU-021   | DELETE por propietario, confirmación, cancelación y carrito vacío. MySQL y DOM.                   | Revisión visual del recorrido con teclado.                   |
| HU-022   | Totales, redondeo, descuentos vigentes y actualización tras mutaciones. Casos puros, MySQL y DOM. | El cálculo de descuento está implementado; la administración de campañas es HU-014. Acordar política comercial antes del checkout. |

## Rendimiento local

Cada usuario alternó una lectura de catálogo y una lectura de su propio carrito, con 200 ms
entre solicitudes. Cada lectura de carrito verificó el JWT, el estado del usuario y sus roles.
La CPU y RSS son del backend, sin incluir el generador. El p95 anterior del carrito se refiere
a la rama con identidad provisional y una mezcla distinta de rutas.

| VU × s  | Catálogo solicitudes | Catálogo media / p95 / p99 ms | Carrito solicitudes | Carrito media / p95 / p99 ms | p95 carrito anterior ms | Pico cola | CPU de un núcleo | RSS MiB |
| ------- | -------------------- | ----------------------------- | ------------------- | ---------------------------- | ----------------------- | --------- | ---------------- | ------- |
| 10 × 20 | 435                  | 20,73 / 30,03 / 66,01         | 435                 | 28,07 / 38,28 / 72,17        | 18,75                   | 9         | 8,44 %           | 107,36  |
| 25 × 20 | 1088                 | 20,89 / 30,88 / 36,11         | 1087                | 28,95 / 43,16 / 53,00        | 21,24                   | 40        | 14,00 %          | 96,71   |
| 50 × 20 | 2175                 | 21,18 / 31,92 / 40,40         | 2175                | 32,40 / 49,89 / 61,18        | 21,40                   | 71        | 25,41 %          | 111,04  |
| 50 × 60 | 6475                 | 20,95 / 34,11 / 47,16         | 6475                | 32,02 / 52,01 / 81,71        | 22,26                   | 89        | 19,44 %          | 140,27  |

Las 20.345 lecturas respondieron 200. Cada perfil llegó a 10 conexiones y terminó sin conexiones
ocupadas ni pendientes. En las escrituras controladas, 20 PUT simultáneos sobre el mismo carrito
dieron p95 de 233,37 ms. Otros 20 PUT repartidos entre carritos dieron p95 de 46,46 ms. Todos
respondieron 200. La prueba funcional separada comprueba los 404 y 409 esperados.
La comparación de PUT incluye cola, autenticación y SQL. No mide exclusivamente el tiempo de
bloqueo. La diferencia es coherente con la serialización por propietario.

Antes de ajustar el pool, medir con datos representativos por separado el coste de autenticación,
el bloqueo de escrituras y las consultas de referentes. Evaluar con el equipo la reducción de
viajes a MySQL en autenticación y una cola acotada con métricas de adquisición y espera. RNF-006
en esta tabla corresponde a la carga local anterior; la medición sintética posterior está separada
en la sección Docker para no mezclar volúmenes o entornos.

Ver [auditoría y matriz de entrega](revision-entrega.md).

## Validación Docker aislada

La repetición del 2026-12-03 con 1.200 productos sintéticos, 50 JWT independientes y MySQL
temporal obtuvo cero errores en 10, 25 y 50 usuarios concurrentes, también durante 60 segundos.
Para 50 usuarios sostenidos, carrito p95 fue 33,29 ms; los PUT concurrentes dieron p95 de
145,87 ms en el mismo carrito y 34,19 ms en carritos distintos. El pool se recuperó a cero
conexiones ocupadas y pendientes. El inventario no cambió y no se generaron pedidos, pagos ni
movimientos. Los resultados completos, RPS, percentiles, pruebas y límites se documentan en
[auditoría y matriz de entrega](revision-entrega.md); no equivalen a certificación de producción
ni a validación TLS.
