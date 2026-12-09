# Módulo inicio (V01 y R01)

La ruta `/` muestra **V01 Inicio del visitante** y, cuando el rol activo de la
sesión es `CLIENTE`, **R01 Inicio del cliente registrado**. Ambas vistas usan
`LayoutTienda` y comparten la portada (`PortadaTienda`), la consulta pública del
catálogo, el banner de personalización y los beneficios.

- Las categorías y los primeros productos salen de `GET /api/productos`.
- Los enlaces llevan al catálogo filtrado, al detalle de producto y al registro.
- R01 saluda con el primer nombre de la cuenta y muestra el **seguimiento** del
  pedido más reciente que sigue en curso, con `GET /api/pedidos/mios` del módulo
  pedidos y el componente `ProgresoPedido`. Si no hay pedidos en curso, enlaza al
  historial o al catálogo. Al cambiar de cuenta se vuelve a consultar.
- Los estilos propios están en `inicio-visitante.css` e `inicio-cliente.css` y
  usan las variables de `estilos/tokens.css`.

## Dependencias pendientes

- **Fotografías:** el endpoint público todavía entrega `producto-sin-imagen.png`.
  El administrador debe cargar las fotografías definitivas.
- **Más vendidos:** no hay un ranking público (los reportes son del
  administrador, HU-041 a HU-043). La portada muestra productos reales del
  catálogo sin etiquetarlos como populares.
- **Conteos por categoría y valoraciones:** la API no los entrega; la portada no
  inventa cantidades, reseñas ni estadísticas.
- **Personalización:** RF-013 es de prioridad baja. El botón «Personalizar ramo»
  queda deshabilitado hasta integrar ese flujo.

| Estado oficial | Paso en el seguimiento |
| --- | --- |
| `CONFIRMADO` | Confirmado |
| `EN_PREPARACION` | En preparación |
| `EN_CAMINO` | En camino |
| `ENTREGADO` | Entregado, fuera del seguimiento activo |
| `CANCELADO` | Cancelado, fuera del seguimiento activo |

Para validar la pantalla, iniciar el backend y el frontend conforme a
`src/README.md` y abrir la ruta `/`.
