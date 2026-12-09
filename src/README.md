# Código fuente: Aroma de Rosas

| Carpeta | Qué contiene | Tecnología |
| --- | --- | --- |
| `backend/` | API REST que responde en JSON | Node.js 22+, Express 5, MySQL 8 (mysql2), JWT, zod |
| `frontend/` | Aplicación web | React 19, TypeScript, Vite |

La base de datos es el contenedor MySQL de `docker-compose.yml` (en la raíz) y se carga con los
scripts de `docs/fase-4-base-de-datos/scripts`.

## Cómo levantar el proyecto

Requisitos: Docker Desktop, Node.js 22 o superior.

```bash
# 1. Base de datos (desde la raíz del repositorio)
cp .env.example .env        # y poner una contraseña propia en MYSQL_ROOT_PASSWORD
docker compose up -d
#    La primera vez ejecuta 01-crear-tablas.sql, 02-datos-prueba.sql, ... en orden.
#    Para recargar los scripts desde cero: docker compose down -v && docker compose up -d

# 2. Backend
cd src/backend
cp .env.example .env        # y completar DB_CONTRASENA, JWT_SECRETO y DEMO_CONTRASENA
npm install
npm run db:usuarios-demo    # cuentas de prueba con contraseña real (ver abajo)
npm run dev                 # http://localhost:3000/api/salud

# 3. Frontend (otra terminal)
cd src/frontend
npm install
npm run dev                 # http://localhost:5173
```

Ninguna contraseña se escribe en archivos que se suben: van solo en los `.env`, que están en
`.gitignore`. Los `.env.example` muestran qué variables hacen falta, sin valores reales.

`DB_CONTRASENA` es la misma `MYSQL_ROOT_PASSWORD` que pusiste en el `.env` de la raíz. `JWT_SECRETO` puede ser
cualquier cadena larga, por ejemplo la salida de
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

### Cuentas de prueba

`npm run db:usuarios-demo` les pone a estas cuentas la contraseña de `DEMO_CONTRASENA` (del `.env`
del backend). La prueba de humo usa esa misma variable para iniciar sesión:

| Correo | Roles |
| --- | --- |
| `admin@aromaderosas.com` | Administrador |
| `cliente@aromaderosas.com` | Cliente |
| `empleado@aromaderosas.com` | Empleado |
| `repartidor@aromaderosas.com` | Repartidor |
| `equipo@aromaderosas.com` | Administrador, Empleado y Repartidor (para probar A02) |

## Pruebas

```bash
cd src/backend
npm test               # pruebas unitarias, no necesitan base de datos
npm run prueba:humo    # recorre la API contra la base de datos de Docker

cd src/frontend
npm run build          # verifica tipos y compila
```

## Organización por módulos

Cada integrante trabaja en su módulo, en la misma carpeta del backend y del frontend, según el
plan de trabajo de la Fase 6 (`docs/fase-6-desarrollo`):

| Módulo | Backend | Frontend |
| --- | --- | --- |
| Acceso, perfil y recuperación | `backend/src/modulos/acceso` | `frontend/src/modulos/acceso` |
| Cuentas del personal | `backend/src/modulos/usuarios` | `frontend/src/modulos/usuarios` |
| Catálogo administrativo | `backend/src/modulos/catalogo-admin` | `frontend/src/modulos/catalogo-admin` |
| Catálogo público y búsqueda | `backend/src/modulos/catalogo` | `frontend/src/modulos/catalogo` |
| Carrito | `backend/src/modulos/carrito` | `frontend/src/modulos/carrito` |
| Promociones | `backend/src/modulos/promociones` | `frontend/src/modulos/promociones` |
| Checkout y pedidos | `backend/src/modulos/pedidos` | `frontend/src/modulos/pedidos` |
| Entregas del repartidor | `backend/src/modulos/entregas` | `frontend/src/modulos/entregas` |
| Inventario y vistas del empleado | `backend/src/modulos/inventario` | `frontend/src/modulos/inventario` |
| Pagos | `backend/src/modulos/pagos` | `frontend/src/modulos/pagos` |
| Reportes y resumen | `backend/src/modulos/reportes` | `frontend/src/modulos/reportes` |

Cada carpeta tiene un `README.md` con sus historias, pantallas del Figma, tablas y rutas.

## Piezas comunes (Sprint 0)

Ningún módulo las reescribe; si algo falta se propone un cambio aquí en un PR aparte.

| Pieza | Archivo |
| --- | --- |
| Conexión a MySQL y transacciones | `backend/src/config/db.js` |
| Variables de entorno | `backend/src/config/env.js`, `backend/.env.example` |
| Formato común de errores | `backend/src/comun/errores.js` |
| Validación de entrada | `backend/src/comun/validar.js` |
| Autenticación JWT y middleware de roles | `backend/src/middlewares/autenticacion.js` |
| Cliente HTTP con token y errores | `frontend/src/api/cliente.ts` |
| Sesión y rol activo | `frontend/src/estado/sesion.tsx` |
| Protección de rutas por rol | `frontend/src/layouts/ruta-protegida.tsx` |
| Layout del panel y de la tienda | `frontend/src/layouts/` |
| Componentes de formulario y mensajes | `frontend/src/componentes/index.tsx` |
| Estilos de la Guía de estilo del Figma | `frontend/src/estilos/` |

### Formato común de errores

```json
{
  "error": {
    "codigo": "VALIDACION",
    "mensaje": "Revisa los datos enviados.",
    "detalles": [{ "campo": "correo", "mensaje": "El correo no tiene un formato válido." }]
  }
}
```

| Código | HTTP | Cuándo |
| --- | --- | --- |
| `VALIDACION` | 400 | Datos que no cumplen el esquema; `detalles` trae un mensaje por campo |
| `SOLICITUD_INVALIDA` | 400 | JSON mal formado o referencia a un registro inexistente |
| `NO_AUTENTICADO` | 401 | Falta el token o no es válido |
| `SESION_EXPIRADA` | 401 | El token venció (pantalla A11) |
| `CREDENCIALES_INVALIDAS` | 401 | Correo o contraseña incorrectos, sin revelar cuál (RN-30) |
| `SIN_PERMISO` | 403 | El rol no permite la acción (pantalla A10) |
| `NO_ENCONTRADO` | 404 | El recurso o la ruta no existe |
| `CONFLICTO` | 409 | Dato duplicado, por ejemplo un correo o un nombre de categoría |
| `REGLA_NEGOCIO` | 422 | Se incumple una regla de negocio (RN) |
| `CUENTA_BLOQUEADA` | 423 | Bloqueo temporal por intentos fallidos (RN-31, pantalla A05) |
| `ERROR_INTERNO` | 500 | Error no previsto |

### Proteger una ruta

```js
import { autenticar, requerirRol } from '../../middlewares/autenticacion.js';
import { ROLES } from '../../comun/roles.js';

router.get('/admin/pedidos', autenticar, requerirRol(ROLES.ADMINISTRADOR), listar);
```
