# Catálogo público

Responsable: Ivan Andrés Cortes Olaya. Alcance: HU-007, HU-008, HU-015 y HU-016.

## Referencia visual de cliente

La variante de cliente registrado se valida contra el mockup oficial
[C02 · Catálogo cliente](../../../../../docs/fase-5-mockups/wireframes/cliente-variante-fotos/c02-catalogo.png),
que presenta cuatro columnas de productos en escritorio. No se debe cambiar esa distribución
basándose en R02 u otra referencia. La adaptación tablet/móvil debe conservar los productos y
filtros reales; las fotografías reales siguen pendientes de entrega y gestión por el administrador.

## API pública

| Método y ruta            | Respuesta                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `GET /api/productos`     | `200` con `{ items, filtros: { categorias, ocasiones } }`.                                                |
| `GET /api/productos/:id` | `200` con el producto, `descripcion` y `ocasiones`. `404 NO_ENCONTRADO` cuando está inactivo o no existe. |

Cada producto incluye `id`, `nombre`, `precio`, `categoria: { id, nombre }`, `imagenUrl` y
`disponibilidad` (`DISPONIBLE`, `AGOTADO` o `INVENTARIO_NO_DISPONIBLE`). Producto, categoría y
ocasión identifican sus registros con cadenas canónicas. El precio es una cadena decimal con dos
cifras, por ejemplo `"8000.25"`. Las proyecciones SQL conservan el valor exacto en este módulo.

`imagenUrl` sale de `producto.imagen_url` (script `06-producto-imagen.sql`); si es nula se usa
`/imagenes/producto-sin-imagen.png`. El carrito aplica la misma regla. Para tener productos con foto
real en local: `npm run db:productos-demo` (10 ramos y arreglos de rosas; fotos CC0 en
`src/frontend/public/imagenes/productos/`).
Las ocasiones del detalle y los referentes de los selectores usan `{ id, nombre }`.

| Parámetro opcional     | Validación y comportamiento                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `busqueda`             | Recorta espacios exteriores y admite 150 puntos de código. Busca por subcadena del nombre, sin distinguir mayúsculas ni tildes. El término vacío equivale a omitirlo. `%`, `_` y `!` se buscan literalmente. |
| `categoria`, `ocasion` | IDs canónicos de 1 a 65535. Se aplican por intersección y sobre referentes activos.                                                                                                                          |
| `precioMin`, `precioMax` | Límites COP opcionales e inclusivos del precio vigente. Admiten hasta 10 enteros y 2 decimales; no aceptan valores negativos, vacíos ni repetidos. El mínimo no puede superar al máximo. |
| `:id`                  | Entero canónico de 1 a 18446744073709551615. Se valida sin convertirlo a `Number`.                                                                                                                           |

Ejemplos:

```text
GET /api/productos?busqueda=ramo&categoria=2&ocasion=1
GET /api/productos?precioMin=8000.25&precioMax=12000.00&categoria=2
GET /api/productos?busqueda=%25_%21
GET /api/productos/2
```

Zod rechaza parámetros desconocidos, repetidos e inválidos con `400 VALIDACION` en el formato
común. Un segmento de ruta mal codificado devuelve `400 SOLICITUD_INVALIDA`. Los fallos reconocidos
de conexión devuelven `503 SERVICIO_NO_DISPONIBLE`. Los errores inesperados pasan al manejador común.

El catálogo calcula el precio vigente en la fecha comercial de Bogotá con la promoción activa que
aporta el mayor descuento; los empates se resuelven por ID de promoción. Los límites de precio se
aplican al valor decimal redondeado a dos cifras que se muestra y usa el carrito. La consulta
mantiene la comparación decimal y parametrizada. El repositorio consulta productos activos,
incluidos los agotados, ordenados por nombre e ID.
Lee el inventario actual con una unión externa y filtra ocasiones con `EXISTS` para evitar
duplicar productos. Los criterios y el ID son parámetros SQL. Usa `consultar` y `consultarUno`
del pool compartido. Así se conserva HU-007 CA-3 aun cuando RF-007 describe productos disponibles.

## Contratos pendientes

El objeto `filtros` es una solución provisional para incluir referentes activos aunque no tengan
resultados. Se devuelve con cada listado, incluso vacío. El contrato de
`GET /api/categorias` y `GET /api/ocasiones` sigue pendiente. La propuesta mínima es publicar sólo
`{ items: [{ id, nombre }] }` con referentes activos y orden estable. Confirmar DTO y nombres con
Román antes de convertirlos en contratos comunes.

HU-007 y HU-008 quedan pendientes de fotografías reales. HU-008 CA-2 remite a HU-019 para el
botón de compra. Esta etapa conserva el estado Agotado y deja la acción para la integración de
carrito. HU-017 implementa el filtro por precio vigente. La administración de promociones (HU-014) queda fuera del alcance.

## Pruebas y ejecución local

Desde src/backend, ejecutar node --test pruebas/unitarias/catalogo.test.js.

Para la integración MySQL, usar una instancia descartable con el esquema oficial completo, datos de prueba y TLS con CA e identidad verificadas. Ejecutar node --test pruebas/integracion/catalogo-mysql.test.js con la configuración aislada, CATALOGO_MYSQL_UUID y CATALOGO_DEMO_FILE. Este último apunta a un archivo externo que contiene la contraseña de la cuenta administrativa de pruebas.

El aprovisionamiento del administrador debe usar la misma contraseña de prueba para DEMO_CONTRASENA y para el archivo externo. La prueba verifica UUID, esquema, cuenta y TLS antes de escribir. Crea, modifica y desactiva un producto mediante la API administrativa y retira sus datos de prueba.

## Paginación pública (HU-018)

`GET /api/productos` acepta `pagina` como entero decimal canónico entre 1 y 2147483647. Omitirlo equivale a la página 1. Un valor repetido, cero, negativo, decimal o fuera de rango devuelve HTTP 400 con el formato común de validación.

La respuesta conserva `items` y `filtros` y añade:

```json
{
  "paginacion": {
    "pagina": 2,
    "cantidadPorPagina": 12,
    "totalProductos": 29,
    "totalPaginas": 3
  }
}
```

RN-21 y RN-43 establecen un valor predeterminado de 12. El backend admite configurar `CATALOGO_PRODUCTOS_POR_PAGINA` al iniciar el proceso, con un entero de 1 a 100. La API aplica conjuntamente búsqueda, categoría, ocasión y rango inclusivo de precio vigente a la selección y al conteo. Ordena por nombre e ID del producto y vincula `LIMIT` y `OFFSET` como parámetros. Una página válida fuera del intervalo devuelve HTTP 200 con `items: []`, el total filtrado y el número solicitado. Un conjunto vacío tiene cero páginas.

En V02 y C02 los enlaces mantienen los criterios de la URL. Al cambiar un criterio se vuelve a la primera página. Ejemplo: `GET /api/productos?busqueda=rosa&categoria=1&ocasion=1&precioMin=9000&precioMax=10000&pagina=2`.
