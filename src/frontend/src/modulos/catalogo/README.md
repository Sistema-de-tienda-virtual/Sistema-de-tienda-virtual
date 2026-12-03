# Módulo `catalogo` (frontend)

Responsable: Ivan Andrés Cortes Olaya. Inicio, catálogo público, búsqueda, filtros y detalle de producto.

| Pantalla | Ruta | Figma | Historias |
| --- | --- | --- | --- |
| Inicio | `/` | V01; R01 o C01 | HU-007 |
| Catálogo | `/catalogo` | V02; R02 o C02 | HU-007, HU-015, HU-016, HU-017, HU-018 |
| Detalle del producto | `/producto/:id` | V03; R03 o C03 | HU-008 |

## Cómo trabajar en este módulo

- `rutas.tsx` declara las rutas del módulo por zona (`tienda`, `cliente`, `admin`, ...). La aplicación
  las monta sola en `src/rutas.tsx` con el layout y la protección de rol que corresponden.
- Las pantallas van en esta carpeta, una por archivo, en minúsculas con guiones (`listado-productos.tsx`).
- Para hablar con la API se usa `api` de `src/api/cliente.ts`; los errores llegan como `ErrorApi`
  con el formato común y `error.porCampo()` da los mensajes por campo.
- Formularios, alertas, confirmaciones y estados de carga: `src/componentes`.
- Colores, tipografía y espacios: variables de `src/estilos/tokens.css` (Guía de estilo del Figma).

Los módulos `acceso`, `usuarios` y `catalogo-admin` sirven de ejemplo completo.
