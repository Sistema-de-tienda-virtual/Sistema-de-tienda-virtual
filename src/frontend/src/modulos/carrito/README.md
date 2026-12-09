# Carrito en la tienda

`/carrito` pertenece a la zona cliente de `LayoutTienda`. El detalle del catálogo usa la acción del
carrito. El visitante sigue el flujo oficial de ingreso y retorno. Un usuario multirrol usa el
carrito al elegir CLIENTE. La variante R o C queda pendiente de decisión.

El checklist incluye cantidad, incremento, decremento, confirmación de salida de una línea,
imagen de respaldo, resumen y avisos de inventario. El servidor devuelve los importes después de
cada operación. Cero abre la confirmación y emplea PUT. El botón Eliminar usa DELETE. Los estados
de carga, error y recuperación comparten los componentes y tokens oficiales.

La vista está vinculada al token de sesión. Cambiarlo desmonta el carrito y descarta los resultados
tardíos que pertenezcan a la vista anterior. El cliente HTTP común todavía administra globalmente
la caducidad ante un 401. Una respuesta 401 tardía puede afectar una sesión más reciente: para
cerrar ese caso, el equipo debe acordar comprobar el token de origen antes de borrar la sesión,
además del soporte compartido de `AbortSignal`.

## Validación local

Abrir [catálogo](http://127.0.0.1:5176/catalogo), [detalle](http://127.0.0.1:5176/producto/2) o
[carrito](http://127.0.0.1:5176/carrito). Usar una cuenta CLIENTE de la instancia aislada.

Ejecutar `npm.cmd run verificar-tipos` y `npm.cmd run build` desde `src/frontend`. Desde la raíz
del worktree, repetir las pruebas de interfaz con la configuración local:

```powershell
node ../Sistema-de-tienda-virtual/src/frontend/node_modules/vitest/vitest.mjs run --config ../floristeria-integracion-local/vitest-catalogo.mjs
```

Ese ejecutor reutiliza dependencias instaladas en el desarrollo anterior. Para un clon
independiente, véase la propuesta de manifiesto y lockfile en el README del catálogo. Su adopción
requiere autorización.

## Revisión visual pendiente

El navegador automatizado no estuvo disponible. La suite de DOM valida anuncios, recuperación de
carga, confirmación y cancelación, cambios de cantidad, totales y descarte de respuestas tardías.
Las comprobaciones visuales y el recorrido completo de teclado deben hacerse en Chrome o Edge.

1. Abrir DevTools en modo adaptable. Probar catálogo, detalle y carrito a 1440 × 1000,
   1280 × 800, 768 × 1024, 390 × 844 y 320 × 568. Revisar que no haya desplazamiento horizontal.
2. Recorrer con Tab y Shift+Tab y comprobar contraste y foco visible. Agregar desde detalle,
   revisar el indicador, cambiar cantidades y confirmar que se actualizan los totales.
3. Abrir una eliminación y cancelar con Escape. Comprobar que el foco regresa al control.
   Repetir y confirmar. Reducir una línea a cero y comprobar la confirmación.
4. Usar limitación de red para observar carga y bloquear temporalmente `/api/carrito*` para
   provocar un error. Restaurar la conexión y comprobar el reintento con teclado.
5. Cerrar sesión y entrar de nuevo con la misma cuenta para comprobar persistencia. Entrar con
   otra cuenta para verificar que la vista comienza con su propio carrito.

### Recorrido de revisión y resultados esperados

| Paso | Acción                                                                                                                                                                                      | Resultado esperado                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Sin sesión, abrir catálogo. Buscar parte de un nombre con otra combinación de mayúsculas o tildes. Buscar luego un texto inexistente.                                                       | Aparecen coincidencias activas o un aviso de ausencia. Limpiar la búsqueda recupera el listado correspondiente.                                                               |
| 2    | Elegir categoría y ocasión, mantener un término y abrir un producto. Volver al listado y quitar los filtros.                                                                                | Sólo aparecen coincidencias de todos los criterios. Se conservan los filtros al volver y se restaura el listado al quitarlos.                                                 |
| 3    | Abrir un detalle disponible y pulsar Agregar al carrito sin sesión. Iniciar sesión como CLIENTE en el entorno aislado.                                                                      | El ingreso devuelve al detalle. Se muestran descripción, precio, categoría, ocasión si corresponde e imagen de respaldo. El producto agotado muestra su acción deshabilitada. |
| 4    | Agregar dos unidades y agregar otra del mismo producto. Ir a Carrito.                                                                                                                       | La confirmación y el contador se actualizan. Hay una línea con tres unidades.                                                                                                 |
| 5    | Usar +, − y Guardar. Intentar guardar una cantidad superior al stock.                                                                                                                       | Cada cambio válido actualiza el total. La cantidad excesiva muestra un aviso y conserva la cantidad persistida.                                                               |
| 6    | Con un producto de prueba con promoción activa, revisar precio unitario, subtotal, descuento y total. Si no hay promoción en el fixture, repetir con los datos de la prueba de integración. | La línea indica descuento y el total coincide con lo devuelto por la API. Sin promoción vigente se muestra el precio ordinario.                                               |
| 7    | Abrir Eliminar, recorrer el diálogo con Tab, cancelar con Escape y luego confirmar. Repetir con cantidad cero.                                                                              | Cancelar conserva datos y devuelve el foco al control. Confirmar quita la línea. La última baja deja el carrito vacío y ofrece volver al catálogo.                            |
| 8    | Agregar un producto, cerrar sesión y entrar de nuevo con la misma cuenta. Repetir con un segundo CLIENTE de prueba.                                                                         | Vuelve el carrito del primer cliente. El segundo ve únicamente sus líneas.                                                                                                    |
| 9    | Simular una red lenta y luego bloquear temporalmente la solicitud de catálogo o carrito. Restaurar y reintentar.                                                                            | Se anuncian carga y error. Reintentar recupera la vista sin recargar toda la página.                                                                                          |
| 10   | Repetir con teclado a 1440 × 1000, 1280 × 800, 768 × 1024, 390 × 844 y 320 × 568.                                                                                                           | No hay desplazamiento horizontal. El foco se distingue en navegación, campos, acciones y diálogo. Los mensajes y totales siguen visibles.                                     |
