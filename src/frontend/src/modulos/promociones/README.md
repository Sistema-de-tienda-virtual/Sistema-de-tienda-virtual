# HU-014 · Promociones de temporada

| Pantalla | Ruta |
| --- | --- |
| AD40 · Listado de promociones | /admin/promociones |
| AD41 · Crear promoción | /admin/promociones/nueva |
| AD41 · Editar promoción | /admin/promociones/:id/editar |
| AD42 · Conflicto de promoción | Estado de AD41 devuelto por HTTP 409 |

AD41 usa el mismo formulario para POST y PUT. El porcentaje admite de 0,01 a 99,99 con hasta dos decimales. AD42 muestra el producto, la campaña existente y su vigencia. **Corregir promoción** restaura el borrador y devuelve el foco al nombre de la campaña. **Volver al listado** abandona el borrador. En ambas opciones, el conflicto deja intacta la campaña persistida.

Ejecutar **npm test -- pruebas/promociones.test.tsx pruebas/catalogo** y **npm run build** desde el frontend. Las pruebas focalizadas cubren el listado, el alta, la edición en conflicto, la conservación del borrador, el retorno y el foco.
