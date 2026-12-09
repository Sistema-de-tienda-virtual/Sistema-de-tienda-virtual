# Catálogo público en la tienda

| Ruta            | Vista                                                                 |
| --------------- | --------------------------------------------------------------------- |
| `/`             | Inicio oficial existente, con navegación de `LayoutTienda`.           |
| `/catalogo`     | Listado de productos, búsqueda y filtros. Visitantes: V02; clientes: C02. |
| `/producto/:id` | Detalle del producto. Visitantes: V03; clientes: C03.                 |

Las pantallas usan el cliente HTTP, los componentes y los tokens de Sprint 0. El listado toma sus
referentes de `filtros` en la respuesta de la API. La URL conserva `busqueda`, `categoria`,
`ocasion`, `precioMin` y `precioMax` al entrar al detalle y regresar. El rango de precio permite
cualquiera de los límites, aplica ambos de forma inclusiva y se combina con los otros filtros.
Opera sobre el precio vigente y mantiene precisión COP a dos decimales. Los importes se validan
antes de actualizar la URL; el usuario puede limpiar el rango sin quitar los demás criterios.
Cuando no hay coincidencias por precio se muestra “No hay productos en ese rango de precio”.

La búsqueda se aplica tras 300 ms. El efecto ignora respuestas obsoletas al cambiar la consulta o
desmontar la vista. La ampliación del cliente común con `AbortSignal` sigue pendiente para poder
cancelar también el transporte.

Las vistas anuncian carga y errores, permiten reintentar y distinguen catálogo vacío, ausencia de
coincidencias, categoría sin productos y rango de precio vacío. Las tarjetas formatean COP sin
convertir la cadena decimal completa a un número. La imagen local de respaldo viene del desarrollo
anterior y `imagenUrl` permite sustituirla cuando se acuerde la fuente real.

## Ejecución y pruebas

Desde `src/frontend`, ejecutar estas validaciones:

```powershell
npm.cmd test -- pruebas/catalogo/filtros.test.tsx pruebas/catalogo/catalogo.test.tsx
npm.cmd run verificar-tipos
npm.cmd run build
```

La configuración de Vitest y el lockfile forman parte de esta rama.

La URL conserva también la página al volver del detalle. Al modificar los filtros, la búsqueda vuelve a la primera página.

V02, V03, C02 y C03 conservan sus variantes según la sesión. Las tarjetas llevan al detalle y el detalle muestra disponibilidad, incluso cuando el producto está agotado. Las acciones de compra, la confirmación y el contador se entregarán con el carrito. Las fotografías comerciales siguen pendientes.
