# Inicio del cliente registrado (R01)

La ruta `/` muestra R01 cuando el rol activo de la sesión es `CLIENTE`.
Los visitantes conservan V01. Ambas vistas comparten la portada, la consulta
pública del catálogo, el banner de personalización y los beneficios. La cabecera
y el pie usan el layout de tienda. El carrito se monta por token de sesión y su
contador se obtiene de la API.

## Dependencias pendientes

- **Endpoint de pedidos del cliente autenticado.** El listado y el detalle
  existentes requieren el rol administrador. El contrato para clientes debe
  filtrar por el cliente de la sesión y validar la propiedad de cada pedido
  consultado.
- **Seguimiento real.** La tarjeta indica que el seguimiento está pendiente.
  Con el nuevo contrato podrá mostrar número, estado, franja real y enlace al
  detalle, además de distinguir carga, error y ausencia de pedidos activos.
- **Mis pedidos.** El enlace lleva a la ruta oficial `/mis-pedidos`, que
  actualmente abre una pantalla en construcción.
- **Fotografías comerciales.** El catálogo debe publicar las imágenes
  definitivas para reemplazar los marcadores actuales.
- **Ranking público de ventas.** R01 muestra productos del catálogo. Para
  publicar «Más vendidos» se necesita una clasificación basada en ventas reales.
- **Valoraciones reales.** Se necesita una fuente pública de reseñas
  verificadas para mostrar las puntuaciones y sus recuentos.
- **Personalización de ramos.** El botón «Personalizar ramo» permanece
  deshabilitado hasta que se integre el flujo de RF-013.

| Estado oficial | Paso del mockup |
| --- | --- |
| `CONFIRMADO` | Recibido |
| `EN_PREPARACION` | En preparación |
| `EN_CAMINO` | En camino |
| `ENTREGADO` | Entregado, fuera del seguimiento activo |
| `CANCELADO` | Cancelado, fuera de la secuencia |

## Base de entrega

R01 parte de `b93b194ddee4e362565fbc0cbfb65375505ec1b5`. Su PR apunta
inicialmente a `fase-6/inicio-visitante` mientras V01 se integra en `main`.
