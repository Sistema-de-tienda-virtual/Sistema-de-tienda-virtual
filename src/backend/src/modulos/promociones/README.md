# HU-014 · Promociones de temporada

Todos los endpoints requieren sesión activa y rol ADMINISTRADOR.

| Método y ruta | Resultado |
| --- | --- |
| GET /api/admin/promociones | 200 con la lista, ordenada por inicio e identificador descendentes. |
| GET /api/admin/promociones/:id | 200 con la campaña o 404 si no existe. |
| POST /api/admin/promociones | 201 con la campaña creada en estado ACTIVA. |
| PUT /api/admin/promociones/:id | 200 con la campaña actualizada. Reemplaza la asociación de productos y conserva el estado almacenado. |

El cuerpo de escritura contiene **nombre**, **porcentaje**, **inicio**, **fin** y **productos**. El cliente envía el porcentaje como texto decimal con punto. El intervalo permitido va de 0,01 a 100,00 con hasta dos decimales. Las fechas se representan como YYYY-MM-DD y ambos extremos son inclusivos. Los productos se envían como una lista de identificadores únicos y existentes. Se admiten identificadores enteros seguros o sus representaciones de texto. La respuesta devuelve los identificadores y el porcentaje en texto, productos con id y nombre, el estado almacenado y la vigencia calculada en el calendario de Colombia.

Los errores siguen el formato común. Ante una superposición para un producto, HTTP 409 y el código **PROMOCIONES_SUPERPUESTAS** incluyen una entrada por conflicto en **error.detalles**, con campo, mensaje, producto, promocion, inicio y fin. Un día compartido entre dos periodos también constituye un conflicto. La edición excluye la campaña editada de la comparación. Las campañas activas programadas reservan su intervalo y las inactivas o finalizadas quedan fuera de la comprobación.

RN-19 y RN-42 se aplican sobre las tablas existentes. Cada escritura bloquea la campaña editada y después los productos anteriores y nuevos en orden ascendente de identificador. READ COMMITTED permite detectar una campaña confirmada por la transacción que anteriormente poseía el bloqueo del producto. La actualización de la campaña y sus relaciones se confirma en una sola transacción. Se reutiliza el calendario comercial de Colombia y se conserva la lógica de precio vigente del catálogo y el carrito.

## Validación

La prueba de integración en **pruebas/integracion/promociones-mysql.test.js** usa una instancia descartable MySQL 8.0 con esquema exclusivo, dos cuentas de prueba y TLS verificado. El lanzador debe verificar UUID, esquema y cuenta, y exponer el backend aislado en el puerto 3002. La prueba recibe HU014_ORIGEN, HU014_ADMIN, HU014_CLIENTE y HU014_PASSWORD. El fixture incluye dos productos con stock y un disparador temporal que rechaza la asociación de campañas llamadas «Fallo de prueba» para verificar rollback después de una escritura. Ejecutar desde el backend con **node --test pruebas/integracion/promociones-mysql.test.js** contra ese entorno aislado.
