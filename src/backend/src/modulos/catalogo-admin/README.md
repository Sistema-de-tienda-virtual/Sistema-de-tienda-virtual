# Módulo `catalogo-admin`: Catálogo administrativo: productos, categorías y ocasiones

Responsable: Román Alberto Bolaños Cerquera (plan de la Fase 6, sección 4.1).

| | |
| --- | --- |
| Historias MVP | HU-009 Crear producto, HU-010 Editar producto |
| Historias posteriores | HU-011 Desactivar producto, HU-012 Gestionar categorías y ocasiones |
| Pantallas del Figma | AD20 a AD28 |
| Tablas | `producto`, `categoria`, `ocasion`, `producto_ocasion` |

## Rutas implementadas

Todas exigen sesión con rol ADMINISTRADOR (RN-06).

| Método y ruta | Pantalla | Qué hace |
| --- | --- | --- |
| `GET /api/admin/productos?busqueda=&categoria=&estado=` | AD20 | Lista con código (`PR-001`), categoría, precio, stock y estado. `busqueda` mira nombre, categoría y ocasión |
| `POST /api/admin/productos` | AD21, AD23 | Crea el producto con `{ nombre, descripcion, precio, idCategoria, ocasiones: [ids], fechaIngreso, vidaUtilDias, stockInicial }` |
| `GET /api/admin/productos/:id` | AD24 | Detalle con `ocasiones` (ids), `nombresOcasiones` y `stock` |
| `PUT /api/admin/productos/:id` | AD22, AD23 | Edita los mismos datos sin `stockInicial`: el stock no se cambia desde aquí (RN-15) |
| `PATCH /api/admin/productos/:id/estado` | AD25 | `{ estado: 'ACTIVO' \| 'INACTIVO' }`; no borra ventas ni movimientos (RN-16) |
| `GET\|POST /api/admin/categorias` | AD26, AD27 | Lista (con cuántos productos usa cada una) y crea `{ nombre }`; 409 si el nombre ya existe (AD28) |
| `GET\|PUT /api/admin/categorias/:id` | AD27, AD28 | Detalle y renombrar; 409 si el nombre ya existe |
| `PATCH /api/admin/categorias/:id/estado` | AD26 | `{ estado: 'ACTIVA' \| 'INACTIVA' }` |
| `/api/admin/ocasiones/...` | AD26 a AD28 | Las mismas rutas que categorías |

Los nombres se comparan sin distinguir mayúsculas ni tildes (intercalación de la base), así que
`rosas` choca con `Rosas` (RN-17).

## Para el módulo de inventario

Al crear un producto se crea su fila en `inventario` y, si `stockInicial` es mayor que cero, un
movimiento `ENTRADA` a nombre de quien lo creó, todo en una sola transacción. Después el stock ya
no se cambia desde este módulo: entradas, ventas y merma son del módulo `inventario`.

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
