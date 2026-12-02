# Módulo `acceso` (frontend)

Responsable: Román Alberto Bolaños Cerquera. Registro, inicio y cierre de sesión, recuperación de contraseña y perfil.

| Pantalla | Ruta | Figma | Historias |
| --- | --- | --- | --- |
| Iniciar sesión | `/ingresar` | A01, A04, A05 | HU-002 |
| Crear cuenta | `/registro` | A03 | HU-001 |
| Selección de rol | `/seleccionar-rol` | A02 | HU-002 |
| Recuperar contraseña | `/recuperar-contrasena` | A06, A07 | HU-005 |
| Nueva contraseña | `/restablecer-contrasena` | A08, A09 | HU-005 |
| Sin autorización | `/sin-autorizacion` | A10 | — |
| Sesión expirada | `/sesion-expirada` | A11 | — |
| Cerrar sesión | `/cerrar-sesion` | AD81 | HU-003 |
| Mi perfil | `/perfil` | AD80, R08 o C12 | HU-004 |

## Cómo trabajar en este módulo

- `rutas.tsx` declara las rutas del módulo por zona (`tienda`, `cliente`, `admin`, ...). La aplicación
  las monta sola en `src/rutas.tsx` con el layout y la protección de rol que corresponden.
- Las pantallas van en esta carpeta, una por archivo, en minúsculas con guiones (`listado-productos.tsx`).
- Para hablar con la API se usa `api` de `src/api/cliente.ts`; los errores llegan como `ErrorApi`
  con el formato común y `error.porCampo()` da los mensajes por campo.
- Formularios, alertas, confirmaciones y estados de carga: `src/componentes`.
- Colores, tipografía y espacios: variables de `src/estilos/tokens.css` (Guía de estilo del Figma).

Los módulos `acceso`, `usuarios` y `catalogo-admin` sirven de ejemplo completo.
