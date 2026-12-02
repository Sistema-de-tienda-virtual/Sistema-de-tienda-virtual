# Módulo `carrito` (frontend)

Responsable: Ivan Andrés Cortes Olaya. Carrito de compras.

| Pantalla | Ruta | Figma | Historias |
| --- | --- | --- | --- |
| Carrito | `/carrito` | V06; R04 o C04 y C05 | HU-019, HU-020, HU-021, HU-022 |

## Cómo trabajar en este módulo

- `rutas.tsx` declara las rutas del módulo por zona (`tienda`, `cliente`, `admin`, ...). La aplicación
  las monta sola en `src/rutas.tsx` con el layout y la protección de rol que corresponden.
- Las pantallas van en esta carpeta, una por archivo, en minúsculas con guiones (`listado-productos.tsx`).
- Para hablar con la API se usa `api` de `src/api/cliente.ts`; los errores llegan como `ErrorApi`
  con el formato común y `error.porCampo()` da los mensajes por campo.
- Formularios, alertas, confirmaciones y estados de carga: `src/componentes`.
- Colores, tipografía y espacios: variables de `src/estilos/tokens.css` (Guía de estilo del Figma).

Los módulos `acceso`, `usuarios` y `catalogo-admin` sirven de ejemplo completo.
