# Inicio visitante (V01)

La pantalla reutiliza `LayoutTienda`, el catálogo público y los estilos comunes.
Las categorías y los primeros productos provienen de `GET /api/productos`.
Los enlaces llevan al catálogo filtrado, al detalle de producto y al registro.

## Dependencias pendientes

- **Fotografías:** el endpoint público todavía entrega `producto-sin-imagen.png`.
  El administrador debe proporcionar las fotografías definitivas y el catálogo
  debe publicarlas antes de que la portada pueda mostrarlas.
- **Más vendidos:** no hay un ranking público. El módulo de reportes está
  reservado al administrador y las historias HU-041 a HU-043 son posteriores;
  por eso V01 presenta productos reales del catálogo sin etiquetarlos como
  populares ni ordenarlos por ventas.
- **Conteos por categoría:** la respuesta pública entrega los nombres de las
  categorías activas, no el número de productos de cada una. La portada no
  inventa cantidades.
- **Personalización:** RF-013 es de prioridad baja y no hay flujo público para
  solicitar un ramo personalizado. El botón «Personalizar ramo» permanece
  deshabilitado hasta integrar ese flujo.
- **Datos promocionales:** la API no entrega reseñas ni estadísticas de
  clientes. V01 no muestra valoraciones, cantidades de clientes ni otras
  métricas promocionales.

Para validar la pantalla, iniciar el backend y frontend conforme a
`src/README.md` y abrir la ruta `/`.
