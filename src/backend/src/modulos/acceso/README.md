# Módulo `acceso`: Acceso: registro, sesión, perfil y recuperación

Responsable: Román Alberto Bolaños Cerquera (plan de la Fase 6, sección 4.1).

| | |
| --- | --- |
| Historias MVP | HU-001 Registro, HU-002 Iniciar sesión, HU-003 Cerrar sesión |
| Historias posteriores | HU-004 Editar perfil, HU-005 Recuperar contraseña |
| Pantallas del Figma | A01 a A11, AD80, AD81, R08 o C12 |
| Tablas | `usuario`, `rol`, `usuario_rol`, `recuperacion_contrasena` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `POST /api/auth/registro`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/usuarios/me`
- `PUT /api/usuarios/me`

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
