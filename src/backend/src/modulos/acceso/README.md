# Módulo `acceso`: registro, sesión, perfil y recuperación

Responsable: Román Alberto Bolaños Cerquera (plan de la Fase 6, sección 4.1).

| | |
| --- | --- |
| Historias MVP | HU-001 Registro, HU-002 Iniciar sesión, HU-003 Cerrar sesión |
| Historias posteriores | HU-004 Editar perfil, HU-005 Recuperar contraseña |
| Pantallas del Figma | A01 a A11, AD80, AD81, R08 o C12 |
| Tablas | `usuario`, `rol`, `usuario_rol`, `recuperacion_contrasena` |

## Rutas implementadas

| Método y ruta | Historia | Sesión | Respuesta |
| --- | --- | --- | --- |
| `POST /api/auth/registro` | HU-001 | No | 201 `{ token, usuario }`; 409 si el correo ya existe |
| `POST /api/auth/login` | HU-002 | No | 200 `{ token, usuario: { id, nombre, correo, roles } }`; 401 `CREDENCIALES_INVALIDAS`; 423 `CUENTA_BLOQUEADA` |
| `POST /api/auth/logout` | HU-003 | Sí | 204; el token queda revocado (RN-32) |
| `POST /api/auth/recuperar` | HU-005 | No | 202 con el mismo mensaje exista o no el correo (RN-05) |
| `GET /api/auth/recuperar/:token` | HU-005 | No | 200 si el enlace sirve; 422 `ENLACE_INVALIDO` (A09) |
| `POST /api/auth/restablecer` | HU-005 | No | 200; el enlace queda usado (RN-35) |
| `GET /api/usuarios/me` | HU-004 | Sí | Datos y roles del usuario |
| `PUT /api/usuarios/me` | HU-004 | Sí | Actualiza nombre y correo; 409 si el correo es de otra cuenta (RN-33) |
| `PUT /api/usuarios/me/contrasena` | HU-004 | Sí | Cambia la contraseña verificando la actual |

Reglas cubiertas: RN-02 (contraseña), RN-03 (rol Cliente al registrarse), RN-04 (bcrypt), RN-30
(mensaje genérico), RN-31 (bloqueo de `LOGIN_MINUTOS_BLOQUEO` minutos tras `LOGIN_MAX_INTENTOS`
fallos), RN-34 (enlace de 30 minutos; se guarda solo su hash SHA-256) y RN-35 (un solo uso).

Sin servidor de correo, el enlace de recuperación se escribe en la consola del backend y, con
`RECUPERACION_MOSTRAR_ENLACE=true`, también se devuelve en la respuesta (solo desarrollo).

## Archivos

- `rutas.js`: rutas con su prefijo completo y `autenticar` donde hace falta sesión.
- `servicio.js`: lógica y consultas (`consultar`, `consultarUno`, `transaccion` de `config/db.js`).
- `esquemas.js`: validación de entrada con zod.
