# Módulo `pagos` (frontend)

Responsable: Jorge Steven Gutierrez Fierro. Consulta de pagos persistidos y sus estados; no hay simulador ni aprobación automática.

| Pantalla | Ruta | Figma | Historias |
| --- | --- | --- | --- |
| Transacciones | `/admin/pagos` | P01 a P05; AD71, AD72 | HU-027, HU-028 |

## Cómo trabajar en este módulo

- `rutas.tsx` declara las rutas del módulo por zona (`tienda`, `cliente`, `admin`, ...). La aplicación
  las monta sola en `src/rutas.tsx` con el layout y la protección de rol que corresponden.
- Las pantallas van en esta carpeta, una por archivo, en minúsculas con guiones (`listado-productos.tsx`).
- Para hablar con la API se usa `api` de `src/api/cliente.ts`; los errores llegan como `ErrorApi`
  con el formato común y `error.porCampo()` da los mensajes por campo.
- Formularios, alertas, confirmaciones y estados de carga: `src/componentes`.
- Colores, tipografía y espacios: variables de `src/estilos/tokens.css` (Guía de estilo del Figma).

Los módulos `acceso`, `usuarios` y `catalogo-admin` sirven de ejemplo completo.
