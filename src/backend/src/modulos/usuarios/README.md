# Módulo `usuarios`: Cuentas del personal

Responsable: Román Alberto Bolaños Cerquera (plan de la Fase 6, sección 4.1).

| | |
| --- | --- |
| Historias MVP | HU-006 Crear cuentas de empleados y repartidores |
| Historias posteriores | — |
| Pantallas del Figma | AD50 a AD54 |
| Tablas | `usuario`, `rol`, `usuario_rol` |

## Rutas propuestas

Se confirman en el Sprint 0. Todas cuelgan de `/api`.

- `GET /api/admin/usuarios`
- `POST /api/admin/usuarios`

## Cómo trabajar en este módulo

- `rutas.js`: define las rutas con su prefijo completo (por ejemplo `/admin/pedidos`) y les pone
  `autenticar` y `requerirRol(...)` de `middlewares/autenticacion.js`.
- `servicio.js`: consultas a la base de datos con `consultar`, `consultarUno` y `transaccion` de
  `config/db.js`. Los nombres de tablas y columnas son los de `01-crear-tablas.sql`.
- `esquemas.js`: validación de entrada con zod y `validar()` de `comun/validar.js`.
- Los errores se lanzan con `errores.*` de `comun/errores.js` para respetar el formato común.

El módulo `acceso` sirve de ejemplo completo.
