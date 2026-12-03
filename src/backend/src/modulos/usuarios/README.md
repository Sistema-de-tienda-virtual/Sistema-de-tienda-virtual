# Módulo `usuarios`: cuentas del personal

Responsable: Román Alberto Bolaños Cerquera (plan de la Fase 6, sección 4.1).

| | |
| --- | --- |
| Historias MVP | HU-006 Crear cuentas de empleados y repartidores |
| Pantallas del Figma | AD50 a AD54 |
| Tablas | `usuario`, `rol`, `usuario_rol` |
| Requiere | `04-rol-empleado.sql` (rol EMPLEADO) |

## Rutas implementadas

Todas exigen sesión con rol ADMINISTRADOR (RN-06).

| Método y ruta | Pantalla | Qué hace |
| --- | --- | --- |
| `GET /api/admin/roles` | AD51 | Roles de la tabla `rol` |
| `GET /api/admin/usuarios?busqueda=&rol=&estado=&tipo=` | AD50 | Lista cuentas con sus roles. Por defecto solo el personal (`tipo=personal`); `tipo=todos` incluye clientes |
| `POST /api/admin/usuarios` | AD51, AD54 | Crea la cuenta con `{ nombre, correo, contrasena, roles: [...] }`; 409 si el correo existe |
| `GET /api/admin/usuarios/:id` | AD52 | Detalle |
| `PUT /api/admin/usuarios/:id/roles` | AD52 | Reemplaza los roles del personal (`ADMINISTRADOR`, `EMPLEADO`, `REPARTIDOR`); el rol CLIENTE se conserva |
| `PATCH /api/admin/usuarios/:id/estado` | AD53 | `{ estado: 'ACTIVO' \| 'DESACTIVADO' }`; reactivar también levanta un bloqueo temporal |

Reglas: una cuenta puede tener varios roles (RN-G6); el administrador no puede desactivarse ni
quitarse su propio rol de administrador. Desactivar una cuenta corta su sesión de inmediato porque
`autenticar` revisa el estado en cada petición.

## Para el módulo de pedidos (asignar repartidor, AD14 y AD15)

La lista de repartidores disponibles es
`GET /api/admin/usuarios?rol=REPARTIDOR&estado=ACTIVO` (sección 6 del plan).
