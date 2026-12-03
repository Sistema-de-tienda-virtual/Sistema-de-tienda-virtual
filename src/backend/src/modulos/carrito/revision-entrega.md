# Revisión de entrega de catálogo y carrito

La evidencia corresponde al entorno aislado de integración y a las pruebas del worktree.
Los nombres de archivos de pruebas en esta revisión se refieren a las carpetas `pruebas`
del backend o del frontend, según corresponda.

## Matriz de aceptación

**V** = implementado y verificado para el escenario indicado. **P** = implementado con
validación pendiente. **D** = pendiente de decisión del equipo. **N** = no implementado.
Un criterio puede reunir partes en estados distintos.

| Criterio original                                                                         | Estado y evidencia                                                                                                                        |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| HU-007 CA-1 · Ver imagen, nombre y precio de productos disponibles                        | P: nombre, COP y marcador de imagen verificados; N para fotografías reales, responsabilidad del administrador. No bloquear catálogo funcional por placeholders. |
| HU-007 CA-2 · Mostrar catálogo vacío                                                      | V. Respuesta vacía en backend y texto de catálogo vacío en `catalogo.test.tsx`.                                                           |
| HU-007 CA-3 · Mostrar Agotado e impedir agregar desde el listado                          | V. Estado agotado en UI y API. Las tarjetas ofrecen navegación al detalle.                                                                |
| HU-007 CA-4 · Excluir desactivados                                                        | V. Desactivación mediante API administrativa en `catalogo-mysql.test.js`.                                                                 |
| HU-008 CA-1 · Ver nombre, descripción, precio, imagen, categoría/ocasión y disponibilidad | P: campos y navegación comprobados en MySQL y DOM; N para fotografías reales, responsabilidad del administrador.                          |
| HU-008 CA-2 · Acción deshabilitada y etiquetada Agotado                                   | V en pruebas de DOM y servicio/MySQL; pendiente una captura de navegador en estado agotado.                                                |
| HU-008 CA-3 · Mostrar producto no encontrado para ausente o desactivado                   | V. 404 en MySQL y pantalla de ausencia en DOM.                                                                                            |
| HU-015 CA-1 · Encontrar activos por subcadena del nombre                                  | V. Búsqueda parcial y exclusión de inactivos en la prueba MySQL.                                                                          |
| HU-015 CA-2 · Aviso si no hay coincidencias                                               | V. Prueba de DOM en `filtros.test.tsx`.                                                                                                   |
| HU-015 CA-3 · Búsqueda vacía recupera el catálogo                                         | V. El backend omite el término vacío; el DOM limpia la consulta y mantiene filtros explícitos si los hay.                                 |
| HU-015 CA-4 · Ignorar tildes y mayúsculas                                                 | V. Búsqueda con Órquidea/ORQUIDEA y comodines literales en MySQL.                                                                         |
| HU-016 CA-1 · Aplicar categoría u ocasión                                                 | V. Filtros individuales en `catalogo-mysql.test.js`. D para el contrato público de referentes; hoy viajan en el listado.                  |
| HU-016 CA-2 · Combinar filtros y nombre                                                   | V. Intersección real en MySQL y persistencia de la URL en DOM.                                                                            |
| HU-016 CA-3 · Avisar si una categoría no tiene productos                                  | V. Referente activo vacío en MySQL y aviso en DOM.                                                                                        |
| HU-016 CA-4 · Quitar filtro y volver al catálogo                                          | V. Caso de DOM que quita una categoría vacía y recupera los resultados.                                                                   |
| HU-019 CA-1 · Agregar, actualizar contador y confirmar                                    | V. C04 real en MySQL temporal: dos POST, cantidades 2 y 3, una línea y confirmaciones HTTP 200; no cambió stock.                          |
| HU-019 CA-2 · Acumular en una sola línea                                                  | V. `carrito-mysql.test.js` y C04 real: acumulación en la misma línea; aislamiento contrastado con otra cuenta.                            |
| HU-019 CA-3 · Rechazar cantidades superiores al stock                                     | V. MySQL/API devuelve 409; C05 real confirma rechazo y conserva el carrito.                                                              |
| HU-019 CA-4 · Acción deshabilitada para agotados                                          | V en pruebas de DOM y servicio/MySQL; pendiente captura de navegador en estado agotado.                                                   |
| HU-019 CA-5 · Persistencia tras salir y entrar                                            | V. `carrito-mysql.test.js` cierra sesión, invalida el JWT, inicia sesión y verifica el mismo carrito.                                     |
| HU-020 CA-1 · Cambiar cantidad válida y recalcular                                        | V. PUT absoluto, actualización en DOM y escrituras concurrentes en MySQL.                                                                 |
| HU-020 CA-2 · Rechazar aumento por encima del stock                                       | V. PUT devuelve 409 y conserva la línea; el servicio calcula el aviso con el stock actual.                                                |
| HU-020 CA-3 · Eliminar al llegar a cero                                                   | V. PUT con cero elimina la línea en MySQL; prueba unitaria de servicio y DOM; C05 real confirma teclado y eliminación.                    |
| HU-021 CA-1 · Eliminar y recalcular                                                       | V. DELETE propio con prueba MySQL y actualización del total en DOM.                                                                       |
| HU-021 CA-2 · Mostrar carrito vacío y enlace al catálogo                                  | V. Última baja en MySQL, estado vacío y enlace en DOM.                                                                                    |
| HU-021 CA-3 · Confirmar antes de eliminar                                                 | V. Cancelar no escribe; confirmar sí. C05 real verifica Tab, Escape, cancelación y retorno; teclado confirmado en navegador.             |
| HU-022 CA-1 · Mostrar subtotal y total correctos                                          | V. Suite `carrito-importes.test.js`, MySQL y renderizado exacto en DOM.                                                                   |
| HU-022 CA-2 · Actualizar total sin recarga                                                | V. Vista devuelta por cada mutación y DOM tras agregar, editar y eliminar.                                                                |
| HU-022 CA-3 · Reflejar el precio con promoción                                            | V para calcular y mostrar descuentos: pruebas monetarias, MySQL y C05 real con promoción vigente. HU-014 (administrar promociones) sigue fuera de alcance. |

### Correspondencia con la regresión anterior

El inventario histórico contiene 113 pruebas backend, 34 frontend, 3 de lectura MySQL y 8
de escritura/concurrencia. La nueva suite tiene casos agrupados y pruebas de infraestructura
oficial. Los totales no establecen equivalencia individual.

| Origen                                                                         | Cobertura actual y diferencias                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `catalog.test.js`, `catalog-filters.test.js`, UI de catálogo y `mysql.test.js` | Listado, estados y orden, IDs extremos, DECIMAL, filtro/escape, reintento, navegación y respuestas tardías se trasladaron. Alta/edición/desactivación se prueban vía administración. La lectura MySQL con una cuenta estrictamente de solo lectura ya no se ejecuta como escenario separado. Las rutas públicas de referentes y sus fallos independientes esperan decisión.                                                                                                                                                                                                    |
| `cart.test.js`, `cart-pricing.test.js`, `cart-mysql.test.js`                   | Validaciones, propietario, cabecera, partidas, BigInt, rollback, bloqueo, concurrencia, fecha comercial, promociones y stock tienen cobertura. La identidad provisional fue sustituida por JWT. El escenario anterior de permisos entre esquemas se reemplazó por comprobación positiva de UUID, cuenta y TLS; falta un caso negativo de GRANT entre esquemas en la misma instancia desechable. La promoción vigente el mismo día prueba ambos límites inclusivos; faltan casos MySQL independientes con vigencia futura e inactiva que complementen la prueba de vencimiento. |
| `cart.test.tsx` y `catalog-filters.test.tsx`                                   | Se adaptaron las interacciones a rutas y cliente oficiales. Se descarta el resultado viejo; la cancelación de transporte mediante AbortSignal sigue pendiente.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `app.test.js`, `app.test.tsx`, `http-client.test.ts`                           | Humo cubre salud, 404 y JSON inválido; el proxy, CORS e inicio de sesión se verificaron en la etapa de base. Quedan sin prueba automatizada equivalente el rechazo de origen externo, la barrera anterior de 32 KB, la comprobación DB desde la pantalla inicial y la cancelación en el cliente compartido.                                                                                                                                                                                                                                                                    |
| `database-pool.test.js`, `env.test.js`                                         | Los límites FIFO configurables, adquisición tardía y agotamiento del pool acotado pertenecen a la infraestructura anterior. La medición actual observa el pool oficial. Falta acordar qué garantías incorporar.                                                                                                                                                                                                                                                                                                                                                                |

## Auditoría de seguridad

| Gravedad   | Hallazgo y estado                                                                                                                                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Media      | **401 tardío abierto.** El cliente compartido borra la sesión vigente usando el token que salió con la petición, sin confirmar que ambos tokens coincidan. Puede interrumpir una sesión distinta. La vista ya descarta respuestas de datos obsoletas, pero el efecto global sigue ocurriendo antes de devolver el error. |
| Media      | **Revocación de alcance limitado.** El JWT revocado se rechaza en el proceso actual y la prueba de logout pasa. El registro de revocación está en memoria y se pierde al reiniciar o cambiar de réplica. Resolver la persistencia y el alcance antes de un despliegue con varias instancias.                             |
| Media      | **Capacidad del pool.** La cola oficial carece de un límite explícito en esta configuración. La carga local anterior observó 89 pendientes; la carga sintética actual, 76. Ambas drenaron completamente. Definir límites tras medir autenticación, bloqueo y adquisición. |
| Baja       | **BIGINT de usuario.** El JWT oficial convierte el sujeto a Number. El carrito rechaza valores inseguros o representaciones no idénticas al sujeto firmado. Eso protege este módulo y deja sin soporte cuentas con IDs fuera del rango seguro. Acordar contrato común como cadena.                                       |
| Baja       | **Carrera de existencias con otros módulos.** Validar stock en el carrito no reserva inventario. La confirmación futura debe volver a validar, bloquear filas y descontar stock en su propia transacción.                                                                                                                |
| Verificado | JWT válido, ausente, inválido, expirado y revocado; cuenta desactivada; rol incorrecto y multirrol; propiedad y reingreso. Un ID en cuerpo o query y campos de dinero externos se rechazan. Los SQL enlazan parámetros. IDs de producto y línea y DECIMAL conservan cadenas exactas.                                     |
| Verificado | Cantidades inválidas, stock insuficiente, bloqueo, rollback y liberación de conexiones. Si commit, rollback o liberación quedan inciertos, se descarta la conexión. Tras una respuesta incierta, recargar el carrito antes de repetir una mutación no idempotente.                                                       |

### Propuesta mínima para Román · 401 de una sesión anterior

Capturar el bearer una sola vez al construir cada solicitud. Ante un 401, conservar la excepción
actual al llamador y la exclusión de `/auth/login`. Ejecutar el efecto de cierre únicamente si el
token capturado sigue siendo el token activo al procesar el error. Encapsular en una operación
`borrarSiVigente(token)` que devuelva si hubo cambio. Emitir el evento de sesión expirada sólo
cuando hubo cambio, sin incluir el token en el evento ni en registros. La comparación y el
borrado deben ser síncronos y ceñirse al registro activo. La segunda de dos respuestas 401 de
la misma sesión verá que ya se invalidó. No hace falta cambiar la API pública de los cinco verbos.

Pruebas propuestas con fetch diferido y almacenamientos de sesión:

1. 401 de la sesión vigente la invalida una vez y emite un evento.
2. Tras salir y entrar como otro usuario, el 401 tardío de la sesión antigua llega al llamador y conserva la nueva sesión.
3. Repetir el caso con el mismo usuario y un JWT nuevo.
4. Dos 401 concurrentes con el mismo bearer producen un único evento.
5. Un 401 anónimo o de login no borra la sesión. Verificar tanto sesión recordada como temporal.
6. Probar cambio en otra pestaña. La comparación síncrona evita carreras dentro de una pestaña. Si se requiere atomicidad entre pestañas, coordinar todas las escrituras de sesión con Web Locks o invalidar por generación específica, sin borrar un registro ajeno.

La propuesta de AbortSignal es separada. Permite cancelar transporte y no sustituye la
comparación del token para solicitudes que ya completaron.

## Pruebas reproducibles · propuesta para aprobación

Metadatos comprobados en los paquetes instalados localmente:

| Paquete                      | Compatibilidad comprobada                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| Vitest 4.1.12                | Node `^20.0.0                                                                                        |     | ^22.0.0  |     | >=24.0.0`. Peer Vite `^6                                                   |     | ^7  |     | ^8`, incluye el Vite oficial 6.4.6. |
| jsdom 27.4.0                 | Node `^20.19.0                                                                                       |     | ^22.12.0 |     | >=24.0.0`. Eleva el piso de la suite sobre Node 22.0 y no declara Node 23. |
| Testing Library React 16.3.3 | Node >=18; React/React DOM 18 o 19 y Testing Library DOM ^10. Incluye React 19.3.1 del lock oficial. |
| Testing Library DOM 10.4.2   | Node >=18; cumple el peer requerido por Testing Library React.                                       |

Mantener Node 24 como runtime de CI y habilitar una comprobación en Node 22.12+ antes de
publicar ese soporte. El backend declara Node >=22; si el equipo requiere que las pruebas
corran desde 22.0, acordar una alternativa de jsdom y validar su árbol de dependencias.
El Vitest prestado en el equipo usa Vite 7.3.8. La compatibilidad declarada con Vite 6 se
comprobó en el manifiesto; el clon limpio con Vite 6 y el lock nuevo queda por ejecutar.

Propuesta concreta:

- Añadir las cuatro dependencias exactas a `devDependencies` de `src/frontend/package.json`
  y el script `"test": "vitest run --config vitest.config.ts"`.
- Crear `vitest.config.ts` con `defineConfig` de Vitest, reutilizar la configuración React
  de Vite y usar `test.include: ['pruebas/**/*.test.tsx']`. Mantener la anotación jsdom de
  las suites. Resolver React, Router y Testing Library desde el mismo proyecto.
- Regenerar el lockfile autorizado. Revisar el diff, comprobar `npm ls vite react react-dom`
  y ejecutar `npm ci`, `npm test` y `npm run build` en un clon limpio en CI.
- Los dos casos MySQL se versionan pero dependen del preload local, la CA, el UUID esperado,
  la cuenta limitada y, para catálogo, el archivo de credencial demo. El humo requiere un
  wrapper local para verificar destino y restaurar los datos demo. Ambos generadores de
  rendimiento viven fuera del repositorio y ejecutan una app contra el MySQL TLS aislado.
- Proponer un bootstrap de pruebas versionado y sin secretos. Obtener host, puerto, esquema,
  cuenta, UUID, CA y credencial demo por variables o archivos ignorados. Rechazar por defecto
  destinos ajenos al contenedor de prueba, comprobar UUID, esquema, cuenta y cifrado en SQL
  antes de escribir, y limpiar fixtures propios en finally. Usar usuarios de carga
  independientes, distinguir errores de negocio e infraestructura y guardar sólo métricas.
  Eliminar rutas de equipo y UUID fijos de los scripts al migrarlos.

## Coordinación y dependencias

- **Román:** confirmar fotografías, referentes embebidos o endpoints públicos, exactitud
  del sujeto JWT, guard de 401 tardíos, AbortSignal, dependencias de prueba, variante R/C y cero.
- **Juan Felipe:** acordar DTO y precio definitivo. Antes de mutar, tomar el mismo bloqueo
  por propietario y esquema, en la misma conexión del pedido. Con una clave de idempotencia
  única por usuario y operación, consultar el resultado existente o procesar la compra una
  sola vez. Revalidar precios, promociones y stock, congelar importes y vaciar sólo el carrito
  confirmado dentro de la misma transacción. Si falla, revertir y conservar el carrito.
- **Jorge Steven:** acordar orden de bloqueo: primero propietario del carrito, después filas
  de inventario en orden creciente de producto. Revalidar y descontar existencias y registrar
  movimientos dentro de la transacción de confirmación, con rollback integral. El carrito
  sólo valida existencias y ofrece un total estimado.

## Entrega de la variante C

La tienda selecciona C02 y C03 cuando la sesión tiene rol activo CLIENTE. V02 y V03 siguen
siendo las referencias para el visitante. El ingreso precede a agregar y acceder al carrito.
La ruta C04 es `/carrito/producto-agregado` y C05 es `/carrito`.

C04 usa el subtotal, descuento y total devueltos por el POST que se acaba de completar.
El importe de las unidades recién agregadas usa el precio vigente unitario en centavos.
La cantidad del envío se muestra por separado de la cantidad acumulada. El historial de
navegación guarda sólo la línea afectada y el resumen de esa operación, vinculados al
identificador de sesión JWT. Cuando se conserva esa entrada al recargar, se restaura el
comprobante sin escribir de nuevo. Una visita directa, una entrada sin comprobante o una
sesión distinta muestran el acceso al carrito real. Es un comprobante de la operación,
así que cambios posteriores del carrito se consultan en C05. Los sugeridos se incorporarán
cuando haya un contrato real de relaciones o recomendación.

## Fotografías propias administradas · propuesta para Román

El DTO actual devuelve `imagenUrl`, con un único respaldo para cualquier producto. El catálogo
administrativo actual permite editar datos de producto y el esquema carece de una relación de
medios. Los PNG de Fase 5 son pantallas completas y sirven de referencia visual. La imagen
provisional y el favicon versionados son los recursos reutilizados de la aplicación.

- **Carga:** interfaz administrativa para cargar, ordenar, reemplazar y eliminar imágenes
  de un producto, con selección de principal y vista previa. Exigir JWT y rol
  ADMINISTRADOR en cada operación. Validar formato decodificando el contenido real,
  con lista permitida JPEG, PNG y WebP. Proponer hasta 5 MiB, máximo de píxeles y cuota
  de galería configurables. Rechazar SVG, firmas incorrectas y decodificaciones fallidas.
  Normalizar la imagen y retirar metadatos mediante una recodificación controlada.
- **Almacenamiento:** almacenamiento de objetos persistente o volumen dedicado fuera de
  la raíz pública. Generar claves opacas de servidor. Ignorar nombres y segmentos de
  ruta proporcionados por el usuario. Exponer únicamente medios activos mediante un
  identificador opaco en acceso público, con Content-Type de la imagen procesada y
  X-Content-Type-Options: nosniff.
- **Migración separada:** crear una tabla propuesta `producto_imagen` con FK de producto,
  clave de almacenamiento única, tipo, tamaño, dimensiones, texto alternativo, posición
  y estado. Designar principal con una FK dedicada o unicidad condicional por producto
  para impedir dos principales, con cambios en transacción. Mantener los productos
  existentes con respaldo hasta que haya una principal. Publicar `imagenUrl` compatible
  y galería ordenada sólo al confirmar el contrato de detalle. Catálogo, C04 y carrito
  consumen la principal. C03 habilitará miniaturas verticales con más de una imagen real.
- **Contratos propuestos:** POST multipart y GET en `/admin/productos/:id/imagenes`;
  PATCH de posición, principal o alt; reemplazo por POST de un objeto nuevo y cambio
  transaccional de referencia; DELETE lógico por imagen. Servir sólo imagen asociada y
  publicada mediante `/media/productos/:idImagen`. Acordar códigos y límites con Román.
- **Consistencia:** subir inicialmente a staging, validar, activar y asociar en transacción.
  Limpiar cargas fallidas y huérfanos con tarea idempotente, cuarentena y periodo de
  retención. Borrar un objeto definitivo sólo tras verificar que carece de referencias.
  Probar autorización, archivos sobredimensionados y mal etiquetados, rutas arbitrarias,
  carreras al cambiar principal, fallo de almacenamiento, rollback, borrado y respaldo.

## Inventario y orden de funcionalidades de Fase 5

Los contratos siguientes son propuestas, no rutas implementadas. «Por asignar» significa
que no encontré HU/RF dedicado en el inventario oficial. La prioridad de esas entradas
debe definirse con el equipo.

| Funcionalidad y mockup                                 | HU/RF y prioridad                                                            | Responsable y estado                                                                                                               | Tablas, migración y API propuestas                                                                                                           | Dependencias y pruebas                                                                     |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Favoritos · V02/R02/C02, V03/R03/C03, C04              | Por asignar                                                                  | Equipo, por asignar. Iconos de prototipo                                                                                           | Tabla usuario-producto con unicidad. GET/PUT/DELETE de favoritos propios                                                                     | Sesión, propiedad, idempotencia y sincronización                                           |
| Valoraciones y estrellas · V02/R02, V03/R03/C03        | Por asignar                                                                  | Equipo, por asignar. Datos de muestra                                                                                              | Tabla de valoración con escala y unicidad acordadas. GET de agregado y escritura autenticada                                                 | Relación con compra y moderación. Probar límites y recálculo                               |
| Reseñas · V03/R03                                      | Por asignar                                                                  | Equipo, por asignar. Datos de muestra                                                                                              | Tabla de reseña o extensión de valoración. GET/POST y moderación                                                                             | Usuario, producto/pedido y política de publicación. Probar propiedad, texto y ocultamiento |
| Personalización · V01/R01, C03, AD73/AD74              | HU-013/RF-013, baja                                                          | Román según Fase 1. Pendiente                                                                                                      | No hay tabla de solicitudes. Migración y POST/GET de solicitudes                                                                             | Acordar formulario, estados, privacidad y validación del texto                             |
| Dedicatoria · V03/R03, V06/R04, R05/C06                | HU-025/RF-025, media                                                         | Juan Felipe. Pendiente de checkout                                                                                                 | Existe `pedido.dedicatoria`. Escribir en pedido. Dedicatoria por línea requeriría otro contrato y migración                                  | Máximo 200, opcional, persistencia y propiedad                                             |
| Tamaños · V03/R03 y líneas V06/R04                     | Por asignar                                                                  | Román y Jorge Steven para modelado, asignación pendiente                                                                           | No hay variantes/SKU en `producto`. Proponer variante, precio, stock y FK en líneas                                                          | Datos de catálogo e inventario. Probar stock y precio por variante                         |
| Productos relacionados · V03/R03, C04                  | Por asignar                                                                  | Iván propone contrato con Román. Pendiente                                                                                         | `producto`, `categoria` y `producto_ocasion` permiten una regla real sin migración; relación editorial requeriría tabla. GET de relacionados | Acordar criterio, orden, exclusión del propio e inactivos, resultado vacío                 |
| Ordenamiento · V02/R02/C02                             | Por asignar                                                                  | Iván propone catálogo. Pendiente                                                                                                   | `producto` permite ordenar por nombre/precio con IDs de desempate; popularidad requiere métrica definida. Query validada de listado          | Acordar valores y probar empates, filtros y paginación                                     |
| Filtro por precio · V02/R02/C02                        | HU-017/RF-017, media                                                         | Iván. Pendiente tras MVP                                                                                                           | `producto.precio` e índice disponibles. Query de mínimo/máximo en listado                                                                    | Acordar precio base o vigente. Probar DECIMAL, límites e intersección                      |
| Paginación · V02/R02/C02                               | HU-018/RF-018, media                                                         | Iván. Pendiente tras MVP                                                                                                           | `producto` e índices. Contrato de cursor/página y metadatos                                                                                  | Orden estable, filtros preservados, páginas vacías y límites                               |
| Promociones de temporada · V03/R03, carrito, AD40–AD42 | HU-014/RF-014, baja                                                          | Iván según el reparto de Fase 6. Coordinar con Román la entrada al catálogo administrativo. El carrito ya lee y calcula descuentos | `promocion` y `producto_promocion` existen. CRUD admin y reglas de superposición                                                             | Vigencia Bogotá, elegibilidad, descuentos y coexistencia                                   |
| Códigos promocionales · V06/R04                        | Por asignar; distinta de HU-014                                              | Equipo comercial y checkout. Pendiente                                                                                             | No hay tabla de códigos. Proponer código, condiciones y usos, validación y aplicación transaccional                                          | Elegibilidad, cuota, caducidad, concurrencia y redondeo                                    |
| Información de envío · V06/R04/C04/C05, R05/C06        | HU-023/024, RF-023/024, alta para dirección y franja; tarifa a acordar       | Juan Felipe con Iván para mostrar el resumen. Pendiente de cotización                                                              | `zona`, `franja_horaria`, `direccion_entrega` y `pedido`. Cotización requiere regla/contrato y posible persistencia del coste                | Cobertura, cupo, importe y revalidación                                                    |
| Checkout · R04/C05 → R05/C06 y confirmación            | HU-023–026, RF-023–026, alta salvo dedicatoria media; HU-027/028 pago, media | Juan Felipe, con Jorge Steven para inventario e Iván para carrito. Fuera de esta etapa                                             | Pedido, línea, dirección, franja, pago e inventario existentes. API de confirmación con idempotencia y revisión de migración                 | Autorización, rollback, stock, bloqueo, vaciado, importe congelado y confirmación          |

Después de aprobar el MVP: acordar primero los contratos de fotos y referencias, preparar
HU-017 y HU-018 como cambios independientes con orden estable, y preparar HU-014 desde el módulo de promociones de Iván con
Román en una entrega posterior con sus pruebas administrativas. El resto requiere
priorización y asignación explícitas. El inicio V01/C01 pertenece a otros integrantes.

## Cabecera y pie compartidos · propuesta

Los mockups V02/V03 y C02–C05 muestran buscador global, navegación según sesión, perfil
compacto, icono de bolsa con contador y una franja comercial. Proponer que el buscador
navegue a `/catalogo?busqueda=...`, que el contador lea el carrito de la sesión cliente
y que la franja sólo muestre mensajes y condiciones confirmados. En móvil, mantener
acceso a búsqueda, perfil y carrito sin desbordamiento y con orden de foco coherente.

El pie oficial es oscuro y tiene columnas de marca, tienda, ayuda y contacto. Reutilizar
los tokens tras acordar contraste y contenido. Apilar columnas en móvil y comprobar
destinos reales, teclado y lectura. La cabecera y el pie actuales pertenecen al layout
compartido y esta etapa no los modifica.

## Segunda etapa · plan para aprobación

La Fase 1 cita a Román en HU-014. El reparto de Fase 6 y el README de `promociones`
asignan a Iván los módulos catálogo, carrito y promociones. Iván implementaría HU-014
en su módulo y coordinaría con Román el menú, los permisos y el selector de productos
del panel. Los mockups AD40–AD42 muestran listado, formulario y conflicto. V02 y C02
muestran respectivamente campos de rango o deslizador y controles de páginas.

### HU-014 · Promociones de temporada

1. Implementar el módulo `promociones` con GET/POST `/api/admin/promociones` y PUT
   `/api/admin/promociones/:id`, según su README y con ADMINISTRADOR. Acordar con Román
   la navegación y el catálogo de productos elegibles. AD40 lista campañas y vigencia.
   AD41 permite elegir uno o varios productos, nombre, fechas y porcentaje. AD42
   informa el conflicto y conserva el formulario para corregir.
2. Usar `promocion` y `producto_promocion`. Validar calendario real, inicio ≤ fin,
   porcentaje decimal exacto mayor que cero y hasta 100, e IDs de productos existentes
   y sin duplicados. Fecha comercial de Bogotá y extremos incluidos. Una promoción
   fuera de rango o inactiva muestra el precio base.
3. Aplicar RN-19/RN-42 bajo una transacción. Antes de consultar solapamientos, bloquear
   las filas de producto en orden ascendente de ID. Al editar, abarcar la unión de
   asociaciones actuales y nuevas y serializar la edición de la campaña. Detectar
   intersección inclusiva de intervalos activos, incluso futuros. Si hay conflicto,
   devolver 409 con los productos afectados. Aplicar el mismo protocolo a toda
   operación que pueda activar o reasociar una campaña.
4. Compartir una política de precio vigente entre promociones, catálogo, detalle y
   carrito. Proponer campos de precio base, importe vigente y promoción aplicable,
   conservando centavos exactos y el redondeo unitario decidido para el carrito.
   El desempate actual del carrito es defensivo. No sustituye prevenir solapamientos.
   Juan Felipe revalidará y congelará el precio en checkout (RN-13) con su transacción.
5. Probar roles, fechas inválidas e inclusivas, 0 y 100, vencimiento, campañas futuras,
   productos ausentes, edición y solapamientos concurrentes, rollback, visualización y
   coincidencia de centavos entre catálogo, carrito y checkout. AD40–AD42 se revisan
   visualmente. Códigos promocionales tienen un contrato distinto y quedan fuera.

### HU-017 · Rango de precio

1. Proponer `GET /api/productos?precioMin=25000.00&precioMax=65000.00`. Cada límite puede
   omitirse y es inclusivo. Validar cadena decimal COP no negativa, hasta 10 dígitos
   enteros y hasta dos decimales. Rechazar marcas de moneda, exponentes, duplicados,
   desbordamiento y mínimo superior al máximo con 400. Comparar en centavos con BigInt
   y enlazar valores DECIMAL en SQL.
2. HU-017 y RN-37 exigen activos y no precisan la relación con promociones. Proponer
   precio vigente mostrado al usuario. Antes de HU-014 ese precio coincide con el base
   publicado por el catálogo. Cuando se publiquen promociones, aplicar el mismo precio
   vigente y redondeo al listado, su filtro y el conteo. Acordar el cambio de contrato
   con Román y Juan Felipe. El índice existente de estado/precio ayuda con precio base.
   Medir con EXPLAIN la variante de precio calculado.
3. Mantener intersección con `busqueda`, `categoria` y `ocasion`. Persistir mínimos y
   máximos en URL, preservar al volver del detalle y limpiar junto al resto de filtros.
   Usar dos campos con etiquetas en V02. Para C02, representar el control de rango del
   mockup con alternativa numérica operable por teclado. El rango inválido conserva
   resultados válidos y muestra error. Sin coincidencias, mostrar el mensaje de CA-3.
4. Probar un límite, ambos extremos, igualdad, rango invertido, valores con centavos,
   intersección, activos, sin resultados, restauración de URL y precios promocionales
   una vez que HU-014 esté disponible.

### HU-018 · Paginación

1. Proponer `pagina` desde 1 y `porPagina` configurable, predeterminado 12 por RN-21/43,
   límite propuesto 48 y página máxima inicial 10000 sujeta a medición. Validar enteros
   canónicos. Responder `{items,filtros,paginacion:{pagina,porPagina,total,totalPaginas}}`.
   El conteo usa exactamente las mismas condiciones que la página, incluidos los
   precios acordados en HU-017.
2. Orden inicial estable por `p.nombre, p.id_producto`, con `LIMIT/OFFSET` parametrizados.
   Evitar duplicados al filtrar por ocasión. Si se requiere consistencia entre conteo
   y página en una respuesta, usar una transacción de lectura con snapshot común.
   Entre peticiones concurrentes, un cambio de catálogo puede desplazar resultados.
3. Mantener rango, búsqueda, categoría y ocasión en la URL al cambiar de página.
   Reiniciar a página 1 al cambiar filtros o tamaño. Mostrar total y controles
   Anterior/Siguiente con página activa accesible. Desactivar Siguiente al final. Para
   una página fuera de rango, devolver 200 con lista vacía y metadatos, ofreciendo
   volver a la primera o última disponible. Con total 0, mostrar el vacío del filtro.
4. Probar 0/12/13 elementos, empates de nombre, última página y parcial, límites,
   filtros combinados, navegación Atrás y restablecimiento. Medir EXPLAIN del conteo y
   listado con volumen representativo. Si el OFFSET profundo supera el presupuesto,
   proponer cursor antes de cambiar el contrato.

Propuesta de orden tras autorización: HU-017 con precio publicado, HU-018 después de HU-017,
y HU-014 con coordinación administrativa y revisión de precio vigente. Commits independientes:
`feat(catalogo): filtra productos por rango de precio`,
`feat(catalogo): pagina resultados y conserva los filtros` y
`feat(promociones): administra campañas y publica precios vigentes`.

## Reproducibilidad · cambios exactos para autorizar

Versiones del lock oficial: Vite 6.4.6, TypeScript 5.8.3, React/React DOM 19.3.1
y Router 7.18.7. Conservarlas. El ejecutor local actual resuelve Vite 7.3.8,
React, Router y Testing Library mediante alias al repositorio previo. Las pruebas
usan fixtures independientes, anotación jsdom y limpieza de mocks/sesión por suite.
No trasladar esos alias al repositorio.

1. En `src/frontend/package.json`, añadir a devDependencies las versiones exactas
   `vitest: 4.1.12`, `jsdom: 27.4.0`, `@testing-library/react: 16.3.3` y
   `@testing-library/dom: 10.4.2`. Añadir `"test": "vitest run --config vitest.config.ts"`.
   Probar con Node 24. Si se promete Node 22, fijar al menos 22.12 para la suite
   jsdom y comprobar también el runner backend en esa versión. Mantener la política de
   soporte de producción separada de los requisitos de pruebas.
2. Crear `src/frontend/vitest.config.ts` con `defineConfig` de `vitest/config`, el plugin
   React ya instalado y `test.include: ['pruebas/**/*.test.tsx']`. Mantener anotaciones
   jsdom. Sin rutas externas. Validar una instancia de React/React DOM/Router y el
   Vite oficial con `npm ls vite react react-dom react-router-dom`.
3. Regenerar sólo `src/frontend/package-lock.json` con las dependencias autorizadas.
   En un clon limpio con Node 24, ejecutar `npm ci`, `npm test`, `npm run verificar-tipos`
   y `npm run build` en frontend. En backend, `npm ci` y `npm test`. Validar en CI
   las versiones de Node acordadas antes de retirar el ejecutor externo.
4. Para MySQL, versionar un bootstrap de pruebas TLS aislado, reproducible desde el clon,
   sin tocar el pool de producción. Proponer `DB_HOST`, `DB_PUERTO`, `DB_NOMBRE`,
   `DB_USUARIO`, `DB_CONTRASENA`, `JWT_SECRETO` en entorno ignorado, y
   `CATALOGO_MYSQL_UUID`, `CATALOGO_DEMO_FILE` y `TEST_MYSQL_CA_FILE` en el ejecutor.
   Verificar en SQL UUID, esquema, cuenta y cifrado antes de sembrar. Los guards
   actuales codifican 127.0.0.1:3312 y la cuenta local. Sustituir esos valores por un
   contrato de destino de prueba y comprobaciones que fallen cerradas. Ejecutar ambos
   casos con `node --test --test-concurrency=1`, más el humo oficial bajo el mismo
   guard. La CA y la credencial demo se aprovisionan localmente y no van al lockfile.
5. Versionar los generadores de rendimiento como herramientas optativas, con rutas
   relativas, destino efímero y parámetros de perfiles. Usar cuentas distintas por
   VU, limpieza de fixtures en finally y salida local de métricas sin credenciales.
   Los scripts externos actuales requieren el preload TLS y observan estructuras
   internas de mysql2. Aislar esa instrumentación y documentar cuándo puede variar
   con la versión del driver.

## Pendientes por ámbito

| Pendiente                                          | Ámbito y condición                                                                                                                                               |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 401 tardío, revocación JWT en memoria, AbortSignal | Compartido con Román. Vincular invalidación con el bearer vigente y acordar revocación por réplica. Cancelación de transporte aparte.                            |
| IDs exactos                                        | Catálogo, línea y montos ya usan cadenas. El sujeto de usuario requiere contrato compartido de JWT.                                                              |
| Reproducibilidad y saturación potencial del pool   | Compartido para manifiestos, TLS de prueba, métricas, plazos y límite de cola. Primero validar los cambios propuestos y medir.                                   |
| Referentes y cantidad cero                         | Iván puede adaptar su módulo tras ratificar DTO, rutas públicas y semántica de PUT con el equipo.                                                                |
| Política comercial                                 | Iván, Román y Juan Felipe deben acordar precio publicado, promociones, redondeo y precio definitivo.                                                             |
| Bloqueos de checkout y revalidación de inventario  | Juan Felipe y Jorge Steven, en coordinación con Iván. Mismo bloqueo por carrito y filas de inventario en orden estable, con revalidación en la transacción.      |
| RNF-006                                            | Medir recorrido completo con catálogo representativo, JWT real y carga de checkout tras contar con los contratos. La carga local actual es evidencia preliminar. |

## Preparación de carga sintética actualizada

RNF-006 establece p95 ≤ 3 s para hasta 50 usuarios concurrentes, pero no especifica un tamaño
numérico de catálogo. Antes de medir se fija este volumen para que la ejecución sea reproducible:

| Entidad | Volumen | Justificación |
| --- | ---: | --- |
| Productos | 1.200: 900 activos con stock, 100 activos agotados y 200 inactivos | Mantiene estados representativos y es más de 300 veces el catálogo real de tres productos, sin presentarlo como equivalencia con producción. |
| Categorías / ocasiones | 20 (18 activas) / 12 (10 activas) | Ejercita filtros con referentes activos e inactivos. |
| Promociones | 120: 100 vigentes, 10 inactivas y 10 futuras | Comprueba selección de promociones vigentes y exclusión de campañas que no aplican. |
| Clientes y carritos | 50 clientes de prueba; carrito propio por cliente | Permite una sesión JWT independiente por usuario y escrituras concurrentes en un único carrito o en carritos distintos. |

Todo el seed es ficticio. Se importa una copia temporal del DDL oficial, sustituyendo únicamente
el nombre de esquema en esa copia. MySQL 8.0 usa UUID nuevo, esquema, cuenta, contenedor, volumen y
red privada identificados con la misma etiqueta de ejecución; no se publica ningún puerto. La
aplicación y el generador sólo acceden al MySQL de esa red. Esta carga no certifica TLS ni checkout.

La ejecución planificada es 10, 25 y 50 VU por 20 s, más 50 VU por 60 s; registrar p50/p95/p99,
RPS, errores, conexiones ocupadas, máximo de la cola y drenado del pool. Añadir escrituras
controladas de 20 PUT concurrentes sobre el mismo carrito y sobre carritos independientes. Antes y
después comparar existencias, pedidos, pagos y movimientos de inventario: las operaciones de
carrito no deben alterar ninguno. La prueba se considera incompleta si no registra esos contadores
y la identidad del entorno aislado, sin publicar contraseñas ni tokens.

## Evidencia histórica de navegador y accesibilidad

Las evidencias reales de C04 y C05 están fuera del repositorio en
`C:\Users\Ivan Andres\Desktop\floristeria-integracion-local\evidencias-visuales\C04-real-20261203-100024`
y `C:\Users\Ivan Andres\Desktop\floristeria-integracion-local\evidencias-visuales\C05-final\real-20261203-100922`.
C04 registró dos agregados exitosos (cantidades 2 y 3 en una línea), stock 12 antes/después y cero
pedidos, pagos o movimientos. C05 registró 12 estados de carrito, promoción vigente (8.000,00
bruto, 800,00 de descuento y 7.200,00 neto), rechazo de exceso de stock, 404 al acceder a líneas
ajenas, stock 12 y 8 invariable, y cero pedidos, pagos o movimientos.

En C05 se verificaron Tab, Escape, cancelación, recarga, entradas inválidas sin solicitud,
controles de 44 px y los cinco tamaños responsive sin overflow. La persistencia entre cierre e
inicio de sesión está cubierta por `pruebas/integracion/carrito-mysql.test.js`; para esta auditoría
debe repetirse esa prueba dentro del MySQL sintético y no contra el puerto 3312. Los registros de
C04/C05 son evidencia histórica real; no cuentan como ejecución nueva ni prueban por sí solos
orden/foco visible o contraste en todas las seis pantallas.

## Propuestas de seguridad pendientes de coordinación

| Hallazgo | Ubicación y causa | Responsable / solución propuesta | Pruebas necesarias | Bloqueo |
| --- | --- | --- | --- | --- |
| JWT revocado sólo en memoria | `src/backend/src/comun/tokens.js:16,38-45`; el `Map` no sobrevive reinicios ni se comparte entre procesos, por lo que un token cerrado puede volver a aceptarse en otra réplica. | Román (autenticación). Acordar almacén compartido con expiración hasta `exp`, índice por `jti` y limpieza; no persistir JWT en claro. | Logout validado entre dos procesos, tras reinicio y al expirar; logout concurrente idempotente y limpieza. | Despliegue multiinstancia; la integración local de un proceso no queda bloqueada. |
| Cola del pool ilimitada | `src/backend/src/config/db.js:7-16`; `queueLimit` se omite con `waitForConnections: true`. La cola puede crecer sin límite bajo sobrecarga. | Román (infraestructura backend). Definir máximo y timeout según capacidad; exponer métricas y devolver sobrecarga explícita sin ocultar fallos. | Ocupar las 10 conexiones, exceder cola/timeout, verificar respuesta controlada, drenado completo y ausencia de conexiones filtradas. | Riesgo de disponibilidad para despliegue; no bloquea la lógica local. |
| TLS depende de preloader externo | `src/backend/src/config/db.js:7-16` no fija CA ni verificación. La ejecución previa dependía de `floristeria-integracion-local/backend-local.cjs`. | Román (infraestructura). Configuración explícita de CA montada como secreto y `rejectUnauthorized: true` en producción; falla cerrada ante CA ausente o inválida. | Aceptar CA correcta; rechazar CA errónea/ausente y certificado expirado; confirmar cifrado de sesión y ausencia de downgrade. | Bloquea despliegue; la red privada de carga no acredita TLS. |
| BIGINT de usuario convertido a `Number` | `src/backend/src/middlewares/autenticacion.js:28-30` convierte `sub`; el carrito rechaza IDs no seguros en `src/backend/src/modulos/carrito/rutas.js:20-24`. IDs mayores a `Number.MAX_SAFE_INTEGER` pierden precisión o no pueden autenticarse. | Román y consumidores de autenticación; Iván para el guard del carrito. Contrato común de ID como cadena decimal canónica de extremo a extremo. | Sujetos `2^53−1`, `2^53` y máximo `BIGINT UNSIGNED`; aislamiento, parámetros SQL y comparaciones exactas. | No bloquea IDs actuales; bloquea cuentas futuras fuera del rango seguro hasta migrar el contrato común. |
| 401 tardío de sesión anterior | `src/frontend/src/api/cliente.ts`; el efecto global puede invalidar la sesión vigente tras una respuesta tardía. | Román (cliente HTTP compartido). Aplicar invalidación condicional al bearer capturado y emitir evento sólo si ese token aún es el activo; propuesta detallada y pruebas enumeradas arriba. | 401 diferido tras logout/login con usuario distinto y con el mismo usuario; dos 401 simultáneos; login y sesión temporal; sesión recordada. | Riesgo de regresión durante integración de sesión; requiere revisión compartida antes de cambiar el cliente. |

## Cierre de validación Docker y navegador · 2026-12-03

### Trazabilidad corregida y naturaleza de la evidencia

- **HU-020 CA-3: V.** El contrato es PUT con `cantidad: 0` para borrar la línea; la prueba
  MySQL aislada volvió a pasar y verifica la eliminación. No se clasifica como pendiente.
- **HU-022 CA-3: V para cálculo y presentación.** `cart-pricing.js`, los servicios y las
  pruebas monetarias calculan los descuentos; C05 histórico muestra una promoción real de
  prueba. La creación/gestión de promociones sigue siendo HU-014, fuera del alcance.
- **HU-019: V para persistencia, aislamiento, acumulación y reingreso.** C04/C05 son evidencia
  histórica real; la ejecución nueva de `carrito-mysql.test.js` pasó 1/1 en MySQL desechable.
  La regresión automatizada confirma logout, nuevo login y el mismo carrito. La carga de
  navegador de este cierre interceptó las escrituras y no equivale a una mutación real.
- **HU-007 y HU-008: P.** Los datos de MySQL, nombres, precio y estados están comprobados;
  las fotografías reales siguen pendientes del administrador. Las capturas agotadas que faltan
  no se sustituyen por placeholders como evidencia fotográfica.
- **HU-008 CA-2 y HU-019 CA-4: P.** El estado agotado tiene cobertura de DOM y servicio/MySQL,
  pero no se produjo una captura nueva de navegador en ese estado.
- **HU-016: P/D.** La intersección de filtros está verificada; el contrato de endpoints públicos
  independientes para referentes requiere acuerdo con Román.
- **C02:** la comprobación visual mantiene cuatro columnas en escritorio según el mockup C02
  oficial; no se usa R02 como sustituto. La medición actual observó cuatro columnas a 1440/1280,
  dos a 768 y una a 390/320.

La evidencia histórica de C04/C05 y sus mediciones reales permanece en las rutas indicadas
arriba. Las pruebas nuevas de la suite y MySQL están identificadas como nuevas; la carga de UI
usó datos locales y respuestas de carrito interceptadas. El análisis visual de este cierre no
creó capturas nuevas. La tabla de rendimiento anterior en los README corresponde a una ejecución
local anterior con un catálogo pequeño; no se mezcla con esta carga sintética de 1.200 productos.

### Reproducibilidad y regresión

La copia independiente
`C:\Users\Ivan Andres\Desktop\floristeria-integracion-local\reproducibilidad-docker-20261203-4dca552f`
incluyó los cambios locales, sin reutilizar `node_modules` de otro repositorio. Con las imágenes
disponibles localmente `node:24-bookworm-slim` y `mysql:8.0`:

| Comprobación | Resultado |
| --- | --- |
| `npm ci` en backend y frontend de la copia | Aprobado; paquetes resueltos con los lockfiles. |
| `npm test` en backend | 85/85 aprobadas. La última repetición usó sólo valores ficticios para `DB_CONTRASENA` y `JWT_SECRETO`; no se conectó a una base. |
| `npm test` en frontend | 55/55 aprobadas (3 archivos). |
| `npm run verificar-tipos` en frontend | Aprobado (`tsc -b`). |
| `npm run build` en frontend | Aprobado; Vite 6.4.6, 113 módulos. |
| `node --test --test-concurrency=1 pruebas/integracion/carrito-mysql.test.js` | Aprobado: 1/1 en MySQL temporal aislado. |
| Prettier | No está declarado ni instalado en los manifiestos/copias; no se instaló ni ejecutó. |
| `git diff --check` | Aprobado; Git sólo advierte sobre la conversión LF/CRLF configurada en Windows. |

Las suites principales quedan en 140/140 (85 backend y 55 frontend), frente a la referencia
anterior de 139 (85 + 54). El caso MySQL aislado 1/1 se reporta aparte y no se suma a ese total.

Comandos ejecutados dentro de la copia Docker independiente (Node 24):

```sh
# src/frontend
npm ci
npm test
npm run verificar-tipos
npm run build

# src/backend; variables ficticias requeridas para cargar configuración en la suite unitaria
npm ci
DB_CONTRASENA=synthetic-unused JWT_SECRETO=synthetic-test-secret-not-for-use npm test

# src/backend, conectado sólo a la instancia MySQL temporal por su red privada
node --test --test-concurrency=1 pruebas/integracion/carrito-mysql.test.js
```

Para el perfil sintético, el generador externo ejecuta `node load.mjs`; `node observe.mjs`
corre en paralelo para muestrear el pool. Ambos scripts y sus salidas están en la carpeta de
evidencia; requieren la red Docker privada y un volumen nuevo. No deben apuntarse al MySQL de
integración ni repetirse sobre un volumen ya poblado.

La reproducción de MySQL/rendimiento aún depende del Docker local, las imágenes disponibles,
el wrapper/semilla en `floristeria-integracion-local` y el comportamiento interno del pool
`mysql2` que observa `observe.mjs`. Esos componentes de prueba externos no se versionaron con el
repositorio; por ello, `npm ci` y las suites sí son reproducibles desde la copia, pero recrear
el entorno de carga requiere transferir y revisar ese harness externo.

El primer intento final del backend no llegó a ejecutar pruebas porque faltaba `DB_CONTRASENA`;
se repitió con configuración sintética y aprobó 85/85. No se alteró Windows Application
Control. La instalación mantiene las versiones oficiales de producción del lockfile. El
ejecutor MySQL temporal omite TLS de forma explícita sólo porque la red era privada; esta prueba
no acredita la configuración TLS requerida para despliegue.

### Seguridad: estado y prioridad

| Prioridad | Hallazgo / evidencia | Responsable y estado |
| --- | --- | --- |
| Crítica | No se confirmó un hallazgo crítico dentro del alcance revisado. | — |
| Alta | TLS/CA no quedan configurados explícitamente en el pool compartido; el preloader externo aporta la configuración y esta carga privada desactivó TLS. | Román; bloquea despliegue hasta fijar CA, `rejectUnauthorized: true` y pruebas de rechazo de CA inválida/ausente. |
| Media | 401 tardío puede borrar una sesión nueva; revocación JWT sólo vive en memoria; cola del pool sin límite explícito. | Román; requiere cambios y pruebas compartidas antes de producción/multiinstancia. |
| Baja | JWT convierte IDs `BIGINT` a `Number`; el carrito rechaza IDs inseguros, pero cuentas mayores a `Number.MAX_SAFE_INTEGER` quedan sin soporte común. | Román y consumidores de autenticación; no bloquea los IDs actuales ni el MVP de catálogo/carrito. |

Las pruebas existentes verifican JWT inválido/expirado/revocado, rol y propiedad del carrito,
IDs canónicos, parámetros SQL, cantidades, precios recalculados en servidor, stock, rollback,
bloqueo y descarte/liberación de conexiones. La consulta de grants en MySQL temporal mostró
`USAGE` global y privilegios sólo sobre `floristeria_perf_caaf584ee8b8`; no se otorgó acceso
global a la cuenta sintética. La auditoría anterior confirmó que el servicio de integración
activo obtiene CA y `rejectUnauthorized: true` de su preloader externo y negocia TLS con una
cuenta no root; esa evidencia no cambia que el pool versionado no declare TLS por sí mismo.
`git ls-files` no encontró nombres de credenciales/llaves y `.env` está ignorado. La búsqueda
en módulos de catálogo/carrito no encontró `innerHTML` ni
`dangerouslySetInnerHTML`; esto no sustituye un escaneo XSS completo. No se ejecutó `npm audit`
ni un análisis de dependencias con red. Una revisión anterior de `npm audit --offline` informó
cero vulnerabilidades usando la caché local de avisos; es evidencia histórica, no una consulta
actualizada.

### Carga sintética nueva

Entorno efímero `caaf584ee8b8`: red privada `aroma-mvp-caaf584ee8b8-net`, volumen
`aroma-mvp-caaf584ee8b8-data`, contenedores `aroma-mvp-caaf584ee8b8-api` y
`aroma-mvp-caaf584ee8b8-mysql`, esquema `floristeria_perf_caaf584ee8b8`, UUID MySQL
`f2a0b8e2-ef33-11f1-b4d3-f6fa20bc57e9`. Sin puerto publicado. Sólo datos y contraseñas
ficticios. Al terminar se detuvieron sólo esos dos contenedores; contenedores, red y volumen
se conservaron, sin eliminar nada. Los archivos externos `app.env`/`mysql.env` con valores
sintéticos se borraron. Los servicios originales 5176/3001/3312 permanecieron activos.
El escenario contiene 1.200 productos (1.000 activos, 200 inactivos, 100 agotados),
20 categorías, 12 ocasiones, 120 promociones y 50 clientes/carritos independientes.

| Usuarios × tiempo | Ruta | Solicitudes | RPS | p50 ms | p95 ms | p99 ms | Errores |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 × 20 s | Catálogo | 960 | 48,00 | 3,56 | 9,37 | 25,01 | 0 |
| 10 × 20 s | Carrito | 960 | 48,00 | 3,38 | 8,82 | 15,66 | 0 |
| 25 × 20 s | Catálogo | 2.388 | 119,40 | 4,02 | 10,44 | 18,74 | 0 |
| 25 × 20 s | Carrito | 2.388 | 119,40 | 4,21 | 11,29 | 16,85 | 0 |
| 50 × 20 s | Catálogo | 4.387 | 219,35 | 8,23 | 30,73 | 42,01 | 0 |
| 50 × 20 s | Carrito | 4.387 | 219,35 | 15,50 | 40,20 | 67,55 | 0 |
| 50 × 60 s | Catálogo | 13.666 | 227,77 | 6,23 | 22,10 | 34,58 | 0 |
| 50 × 60 s | Carrito | 13.663 | 227,72 | 7,53 | 33,29 | 46,55 | 0 |

En cada perfil se verificó un JWT independiente por cliente. El pool llegó a 10/10 conexiones
ocupadas y a una cola máxima de 76; después se recuperó a 10 libres, cero ocupadas y cero
pendientes. La observación registró 7.783 muestras.

| Escritura concurrente | Usuarios | Respuestas | p50 ms | p95 ms | p99 ms | Errores |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| 20 PUT al mismo carrito | 20 | 20 × HTTP 200 | 87,95 | 145,87 | 154,17 | 0 |
| 20 PUT a carritos distintos | 20 | 20 × HTTP 200 | 23,34 | 34,19 | 34,22 | 0 |

La comparación antes/después mostró inventario sin cambios: 1.200 filas y stock total 110.000;
los productos, referentes y promociones tampoco variaron. Sólo se añadieron los 50 clientes,
carritos y líneas fixture. Pedidos, pagos y movimientos de inventario se mantuvieron en cero.
Las métricas crudas y el resumen están fuera del repositorio en
`C:\Users\Ivan Andres\Desktop\floristeria-integracion-local\aroma-mvp-caaf584ee8b8\evidence`.
La carga sintética cumple RNF-006 (p95 ≤ 3 s) en este entorno y recorrido de lectura; no certifica
producción, TLS, checkout ni volúmenes externos a los indicados.

### Responsive, teclado y footer

La auditoría de navegador midió 6 pantallas × 5 viewports (1440×1000, 1280×800, 768×1024,
390×844 y 320×568): cero desbordamientos horizontales. También confirmó la reorganización de
columnas descrita para C02, detalle, C04 y C05. En escritorio con contenido corto, el footer
terminó exactamente al borde inferior de la ventana en C04 y C05 vacío; en móvil el documento
se extendió y el footer quedó al final del contenido. La prueba C05 con Escape cerró el diálogo,
devolvió el foco y no emitió DELETE. La comprobación de teclado final registró 96 paradas y
ningún foco sin indicador visible; las llamadas de carrito se interceptaron y el estado de
sesión del navegador se restauró.

Las 33 capturas completas previas (30 de las seis pantallas y cinco viewports, más tres de
carrito vacío) están en
`C:\Users\Ivan Andres\Desktop\floristeria-integracion-local\evidencias-visuales\auditoria-mvp`.
En esta intervención se actualizaron mediciones DOM/CSS, no capturas. C02–C05 usan estado
de sesión/carrito interceptado en navegador; no se enviaron mutaciones a los servicios activos.
La revisión visual previa señaló saltos de línea estrechos en el contenido/precio de C04 a
320 px; requiere aprobación visual, aunque no se detectó desbordamiento.

La accesibilidad **no queda aprobada de forma integral**: el texto “Catálogo” midió 4,15:1
(meta 4,5:1 para texto normal) en V02/C02; algunos chips miden 30–36 px, búsqueda móvil 42 px
y “Limpiar” 32 px, por debajo de 44 px. Los tamaños, contraste y lector de pantalla requieren
seguimiento. No se instaló axe ni se hizo una certificación WCAG.

### Confirmaciones comerciales y coordinación

Confirmar con el equipo antes de publicar: “Envío gratis desde $150.000”, entrega el mismo día
antes de las 2 p. m., el eslogan de flores frescas/hechas a mano, WhatsApp `300 000 0000`,
`hola@aromaderosas.co`, horario, disponibilidad real de enlaces de ayuda y los textos
“Términos · Privacidad” (actualmente sin enlaces). Ratificar también la prioridad de promociones,
redondeo y precio mostrado.

Revisar con Román antes de publicar los componentes compartidos de tienda
`src/frontend/src/layouts/layout-tienda.tsx`, `cabecera-tienda.tsx`, `marca-tienda.tsx`,
`pie-tienda.tsx` y `src/frontend/src/estilos/layouts.css`; además del cliente HTTP
`src/frontend/src/api/cliente.ts`, autenticación `src/backend/src/middlewares/autenticacion.js`,
revocación `src/backend/src/comun/tokens.js` y pool/TLS
`src/backend/src/config/db.js`. No se modificaron estos módulos de seguridad compartidos.

### Commits propuestos y recomendación

Cuando se autorice, separar: (1) UI y pruebas del catálogo; (2) UI y pruebas del carrito/C04;
(3) cabecera, marca, pie y estilos compartidos, después de la revisión de Román; (4) dependencias
Vitest/jsdom/Testing Library, lock y configuración; (5) documentación de auditoría/API. No se
creó ningún commit.

**Recomendación:** el MVP está listo para revisión del equipo, no para declarar aceptación final
ni producción. Siguen pendientes fotografías reales, confirmaciones comerciales, el contraste y
los tamaños táctiles señalados, decisión de referentes, revisión de hallazgos compartidos y TLS
explícito. HU-014, HU-017 y HU-018 no se implementaron.

### Actualización de cierre visual — 2026-12-03

Esta actualización registra los ajustes de contraste y objetivos táctiles del catálogo/carrito,
la composición estrecha de C04 y las evidencias nuevas. No modifica ni reemplaza las conclusiones
históricas de la auditoría.

#### Contraste y objetivos táctiles

- Se reemplazaron los tonos suaves de texto por `#6d5863` en el catálogo, incluyendo estados
  deshabilitados de filtros C02 y controles del carrito. Se eliminó la opacidad que atenuaba
  dichos textos y los botones de compra deshabilitados V03/C03.
- Mediciones de contraste de texto normal: `#6d5863` sobre `#f8e1ea` = 5,25:1; sobre
  `#f4eff1` = 5,72:1; `#be4d78` sobre blanco = 4,64:1. Son mediciones de las combinaciones
  indicadas, no una certificación WCAG integral de todas las pantallas.
- Los filtros y acciones táctiles propios de V02/C02, los controles de compra del detalle y los
  controles de cantidad/eliminación del carrito tienen un mínimo CSS de 44 × 44 px. Los cambios
  son locales a los módulos; no se alteraron estilos compartidos.
- En C04, el breakpoint de 360 px organiza la línea en una columna; con el DOM de prueba a 320 px
  se midió una columna de 209,6 px, imagen de 64 px y ningún desbordamiento horizontal.

#### Evidencia de productos agotados

Se generaron cuatro capturas full-page de V02/V03 con los viewports CSS 1440 × 1000 y 390 × 844,
en `C:\Users\Ivan Andres\Desktop\floristeria-integracion-local\evidencias-visuales\cierre-mvp-20261203`:

- `V02-agotado-final-1440x1000.png` — raster 1781 × 1545.
- `V03-agotado-final-1440x1000.png` — raster 1800 × 1250.
- `V02-agotado-final-390x844.png` — raster 469 × 2994.
- `V03-agotado-final-390x844.png` — raster 469 × 1774.

Los nombres indican el viewport CSS solicitado; el raster PNG es mayor por la escala de píxeles
del navegador integrado y, en capturas full-page, la altura corresponde al contenido completo.
El estado agotado es una simulación visual aislada: se parte de productos leídos anteriormente
del API y solo se cambia en memoria la disponibilidad de Orquídea. No se enviaron escrituras al
API ni a MySQL. No se generaron capturas C02/C03 porque no se dispuso de una sesión CLIENTE de
prueba válida; no se simuló ni se dio por probada la autenticación de esas variantes.

#### Validación del estado final

En una copia independiente, con `node:24-bookworm-slim` y red Docker deshabilitada:

- `npm test`: 55/55 pruebas aprobadas.
- `npm run verificar-tipos`: aprobado.
- `npm run build`: aprobado; Vite 6.4.6 generó la compilación de producción.

La copia de validación fue actualizada con los seis CSS finales. Las pruebas no utilizaron la
base activa. Esto no sustituye pruebas de contraste automatizadas exhaustivas ni la validación
visual de todas las variantes autenticadas.
