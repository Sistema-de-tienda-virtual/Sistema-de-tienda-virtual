# Pruebas defensivas, límites de solicitudes y validación de datos

**Proyecto:** Aroma de Rosas · tienda virtual de floristería
**Fecha:** 9 de diciembre de 2026
**Ámbito:** solo local (`localhost`). Solo cuentas temporales `*@prueba.test`, que se borran al final.
**Cómo repetirlas:** con la API corriendo (`npm run dev` en `src/backend`), ejecutar `npm run prueba:seguridad`.

El catálogo D-01 a D-14 viene de la guía de pruebas defensivas del curso. Este proyecto usa una
API REST con token JWT (sin cookies de sesión ni formularios del servidor), así que cada prueba se
adaptó a su equivalente; la adaptación se explica en la columna «Cómo se probó».

## 1. Controles implementados

| Control | Valor | Dónde |
| --- | --- | --- |
| Intentos fallidos por cuenta (RN-31) | 5, bloqueo de 15 minutos | `modulos/acceso/servicio.js`, `LOGIN_MAX_INTENTOS`, `LOGIN_MINUTOS_BLOQUEO` |
| Inicios de sesión fallidos por IP | 10 por minuto, luego 429 | `middlewares/limite-solicitudes.js`, `LIMITE_LOGIN_FALLIDOS_POR_MINUTO` |
| Solicitudes de recuperación por IP | 20 por hora, luego 429 | `LIMITE_RECUPERACION_POR_HORA` |
| Enlaces de recuperación por cuenta | 5 por hora y 60 s entre solicitudes; la respuesta no cambia (RN-05) | `modulos/acceso/servicio.js`, `RECUPERACION_MAX_POR_HORA`, `RECUPERACION_ESPERA_SEGUNDOS` |
| Cuentas creadas por IP | 20 por hora, luego 429 | `LIMITE_REGISTROS_POR_HORA` |
| Vigencia del enlace de recuperación (RN-34) | 30 minutos, un solo uso, guardado como hash SHA-256 | `modulos/acceso/servicio.js` |
| Contraseñas | bcrypt; tiempo de respuesta igual exista o no la cuenta | `modulos/acceso/servicio.js` |
| Token de sesión | JWT de 8 h, revocado en el servidor al cerrar sesión (RN-32) | `middlewares/autenticacion.js` |
| Tamaño del cuerpo | 100 KB, luego 413 | `app.js`, `middlewares/manejador-errores.js` |
| Cabeceras de la API | CSP `default-src 'none'`, `nosniff`, `DENY`, `no-referrer`, `Permissions-Policy`, HSTS en producción | `middlewares/cabeceras-seguridad.js` |
| Cabeceras del frontend | `nosniff`, `DENY`, `no-referrer`; CSP en la versión compilada | `src/frontend/vite.config.ts` |
| IP real detrás de un proxy | Solo si `CONFIAR_PROXY=true`; si no, se ignora `X-Forwarded-For` | `app.js` |

## 2. Resultados

| ID | Prueba | Cómo se probó | Resultado | ¿Hallazgo? |
| --- | --- | --- | --- | --- |
| D-01 | Bloqueo por cuenta | 6 contraseñas malas a una cuenta temporal | Intentos 1–4: 401. Al 5.º: 423 `CUENTA_BLOQUEADA` y bloqueo de 15 min en la base. La contraseña correcta también da 423 mientras dura. | No. El mensaje sí avisa del bloqueo: lo pide HU-002 (RN-31). |
| D-02 | *Password spraying* | 25 correos distintos con la misma clave desde una IP | **Antes:** 20 de 20 con 401, sin freno. **Ahora:** 401 hasta el 10.º fallo de la IP y 429 con `Retry-After` en el resto. | Corregido (SEC-01) |
| D-03 | Recuperación por cuenta | 7 solicitudes seguidas para la misma cuenta | **Antes:** 7 enlaces creados. **Ahora:** 1 enlace (espera de 60 s y máximo 5 por hora); las 7 respuestas son iguales (202). | Corregido |
| D-04 | Recuperación por IP | 25 solicitudes con correos distintos | **Antes:** 25 de 25 aceptadas. **Ahora:** 429 a partir de la 21.ª. La respuesta es la misma exista o no el correo. | Corregido (SEC-02: la IP real detrás de un proxy queda con `CONFIAR_PROXY`) |
| D-05 | Fuerza bruta del enlace | Token falso de 64 caracteres; revisión del valor guardado en la base | 422 `ENLACE_INVALIDO`. El token se genera con 32 bytes aleatorios y se guarda como hash SHA-256; adivinarlo no es factible. **Antes:** el correo simulado escribía el enlace en la consola también en producción. **Ahora:** en producción solo registra destinatario y asunto (en desarrollo se sigue mostrando para poder probar sin servidor de correo). | Corregido |
| D-06 | Carga controlada | `GET /productos` con 10, 50 y 100 conexiones durante 10 s cada una | Ver tabla de carga. 0 % de errores y p95 muy por debajo de 3 s (RNF-01). | No |
| D-07 | Inyección SQL | `' OR '1'='1`, `'; DROP TABLE usuario; --`, `admin'--`, `UNION SELECT` en el inicio de sesión y en la búsqueda del catálogo | Inicio de sesión: 400 (validación). Búsqueda: 200 sin resultados extra. Ningún 500 ni texto de SQL. Todas las consultas usan `?`. | No |
| D-08 | XSS | Registro con nombre `<script>alert('xss')</script>` | Se guarda como texto. React lo escapa al mostrarlo y el frontend no usa `dangerouslySetInnerHTML`. La versión compilada tiene CSP `script-src 'self'`. | No |
| D-09 | CSRF | Revisión del mecanismo de sesión | No aplica: la sesión viaja en la cabecera `Authorization`, no en cookies, así que otro sitio no puede enviarla. Sin token, 401. | No |
| D-10 | IDOR | Un cliente pide un pedido de otra cuenta y una ruta de administrador | 403 `SIN_PERMISO` sin datos del pedido; la ruta de administrador también da 403. | No |
| D-11 | *Mass assignment* | Registro con `rol`, `roles` y `estado` extra | 201 y la cuenta queda solo con el rol CLIENTE: el esquema descarta los campos que no conoce. | No |
| D-12 | Validación de datos | Ver tabla de validación | Nunca 500. **Antes:** un cuerpo de 200 KB daba 500. **Ahora:** 413. | Corregido |
| D-13 | Sesión | Cierre de sesión, firma alterada y 4 sesiones a la vez | Después de cerrar sesión: 401. Firma alterada: 401. No se usan cookies. No hay tope de sesiones simultáneas. | Observación (ver plan) |
| D-14 | Cabeceras HTTP | Cabeceras de `GET /api/salud` y del frontend | **Antes:** ninguna. **Ahora:** todas las de la tabla de controles; sin `X-Powered-By`. HSTS solo en producción (en local no hay HTTPS). | Corregido (SEC-03) |

### Validación de datos (D-12)

| Caso | Resultado |
| --- | --- |
| Contraseña de 83 bytes | 400 |
| Nombre de 10.000 caracteres | 400 |
| Contraseñas distintas | 400, error en `confirmacion` |
| Correo duplicado | 409, error junto al campo |
| Cuerpo vacío o tipos incorrectos (`nombre: 123`, `contrasena: null`) | 400 con mensaje por campo |
| JSON mal formado | 400 |
| Cuerpo de 200 KB | 413 `CUERPO_DEMASIADO_GRANDE` |
| Id no numérico (`/productos/abc`) | 400 |
| Unicode y emoji (`José 😀`) | 201 y se guarda igual en UTF-8 |

### Carga (D-06)

Se probó en un equipo de desarrollo con la API y MySQL locales, 10 s por escenario.

| Métrica | 10 conexiones | 50 conexiones | 100 conexiones |
| --- | ---: | ---: | ---: |
| Peticiones totales | 10.467 | 9.606 | 10.079 |
| p50 | 9 ms | 49 ms | 95 ms |
| p95 | 14 ms | 78 ms | 127 ms |
| p99 | 19 ms | 138 ms | 146 ms |
| Errores | 0 % | 0 % | 0 % |

## 3. Plan para lo pendiente

| Prioridad | Tema | Acción |
| --- | --- | --- |
| P2 | Sesiones simultáneas (D-13) | Limitar a 3 tokens activos por cuenta y revocar el más antiguo al pasar el tope. |
| P2 | Duración del token | Evaluar bajar de 8 h a 30 minutos con renovación. |
| P3 | Varias instancias de la API | Hoy los contadores por IP viven en memoria; con más de una instancia hay que moverlos a un almacén compartido. |
| P3 | Retención | Borrar periódicamente los enlaces de recuperación vencidos. |
