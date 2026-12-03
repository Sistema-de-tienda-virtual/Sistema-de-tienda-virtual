# Fase 6: Programa funcional

**Entregable:** MVP funcional.

## Contenido

- [`plan-de-trabajo-fase-6.pdf`](plan-de-trabajo-fase-6.pdf): reglas de trabajo, reparto por integrante,
  orden de trabajo, puntos de integración y decisiones pendientes.
- [`../../src/README.md`](../../src/README.md): cómo levantar el proyecto, organización por módulos,
  piezas comunes y formato de errores.

El **código fuente** está en `src/backend` (API) y `src/frontend` (aplicación web).

## Alcance del MVP

Las 27 historias de usuario de prioridad **Alta** de la Fase 1 (restricción R-09). Las de prioridad
Media y Baja se trabajan cuando el MVP de cada módulo esté terminado y aprobado.

## Reparto por módulo

| Responsable | Módulos | Historias MVP |
| --- | --- | --- |
| Román Alberto Bolaños Cerquera | Sprint 0, `acceso`, `usuarios`, `catalogo-admin` | HU-001, HU-002, HU-003, HU-006, HU-009, HU-010 |
| Ivan Andrés Cortes Olaya | `catalogo`, `carrito`, `promociones` | HU-007, HU-008, HU-015, HU-016, HU-019, HU-020, HU-021, HU-022 |
| Juan Felipe Cortes Quintero | `pedidos`, `entregas` | HU-023, HU-024, HU-026, HU-029, HU-030, HU-032, HU-033, HU-034, HU-035, HU-036 |
| Jorge Steven Gutierrez Fierro | `inventario`, `pagos`, `reportes` | HU-037, HU-038, HU-040 |

Cada módulo tiene la misma carpeta en `src/backend/src/modulos/` y en `src/frontend/src/modulos/`,
con un `README.md` que lista sus historias, pantallas del Figma, tablas y rutas propuestas.

## Orden de trabajo

1. **Sprint 0:** estructura base, conexión a la base de datos, autenticación y estilos comunes.
2. **Acuerdo de contratos** entre catálogo/carrito, checkout e inventario/pagos (sección 6 del plan).
   Las funciones internas propuestas ya están en `modulos/inventario/servicio.js` y
   `modulos/pagos/servicio.js`.
3. **MVP** de cada módulo, probado y mergeado.
4. **Segunda iteración:** historias Media y Baja.
5. **Cierre:** prueba completa del flujo principal.
