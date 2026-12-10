# Módulo `pedidos` (frontend)

Responsable: Juan Felipe Cortes Quintero. Checkout, historial del cliente y gestión de pedidos del administrador.

| Pantalla | Ruta | Figma | Historias |
| --- | --- | --- | --- |
| Finalizar pedido y confirmación | `/checkout`, `/checkout/confirmado/:id` | R05 a R06 o C06 a C07 | HU-023, HU-024, HU-025, HU-026 |
| Mis pedidos | `/mis-pedidos` | R07 o C08 y C09 | HU-029, HU-030, HU-031 |
| Pedidos | `/admin/pedidos` | AD11 a AD18 | HU-032, HU-033, HU-034 |
| Configuración de entregas | `/admin/configuracion` | AD70 | — |
| Pedidos por preparar | `/empleado/pedidos` | E02 | HU-033 |

## Cómo trabajar en este módulo

- `rutas.tsx` declara las rutas del módulo por zona (`tienda`, `cliente`, `admin`, ...). La aplicación
  las monta sola en `src/rutas.tsx` con el layout y la protección de rol que corresponden.
- Las pantallas van en esta carpeta, una por archivo, en minúsculas con guiones (`listado-productos.tsx`).
- Para hablar con la API se usa `api` de `src/api/cliente.ts`; los errores llegan como `ErrorApi`
  con el formato común y `error.porCampo()` da los mensajes por campo.
- Formularios, alertas, confirmaciones y estados de carga: `src/componentes`.
- Colores, tipografía y espacios: variables de `src/estilos/tokens.css` (Guía de estilo del Figma).

Los módulos `acceso`, `usuarios` y `catalogo-admin` sirven de ejemplo completo.
