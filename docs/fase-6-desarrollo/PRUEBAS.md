# Validación de la responsabilidad 4.4

## Ejecutadas en este worktree

- `mvnw.cmd -o -q -DskipTests test-compile`: compilación de backend exitosa en modo offline.
- `mvnw.cmd -o -q -Dtest=InventarioServiceSnapshotTest,PagosServiceTest,InventarioControllerValidationTest,SessionProtectedEndpointsTest,SessionAuthenticatedActorProviderTest test`: 24 pruebas, 0 fallos, 0 errores, 0 omitidas. Son pruebas de servicios con dobles, MVC y permisos; no escriben en MySQL.
- `npm run build`: no completó. TypeScript se detuvo porque `node_modules` disponible no contiene `react-router-dom`, aunque está declarado en el manifiesto y lockfile de `main`. No se instalaron dependencias por la restricción de esta entrega.

## No ejecutadas

- Las suites `InventarioServiceMySqlTest`, `InventarioControllerHttpTest`, `InventarioControllerProductionContextTest`, `InventarioPersistenceConsistencyTest` y `ReportingPaymentsIntegrationTest` crean datos de prueba y ejecutan escrituras/limpieza. No se ejecutaron porque no se verificó una instancia MySQL aislada en esta sesión.
- No se ejecutaron migraciones, scripts SQL, ni operaciones contra `floristeria_db`.
- No se probó inicio de sesión end-to-end. El frontend de `main` consume `/auth/login` y espera token/usuario; el backend local existente expone `/auth/session` con cookie y respuesta distinta. Resolver ese contrato requiere coordinación y revisión del módulo de autenticación.
- No se validó renderizado de pantallas en navegador por el bloqueo de dependencias frontend.
- No se comparó contra Figma; las referencias disponibles son textuales.

No se declara recuperación de base de datos ni prueba de runtime protegida exitosa.
