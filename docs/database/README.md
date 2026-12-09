# Scripts MySQL preparados

Todos los scripts son entregables de revisión. Ninguno fue ejecutado durante esta integración.

1. `00-auditoria-esquema.sql` — consultas de metadatos y SHOW CREATE TABLE.
2. `01-migracion-inventario.sql` — propuesta aditiva de timestamps nullable.
3. `02-migracion-movimientos.sql` — propuesta de balances/observación/idempotencia nullable.
4. `03-migracion-pagos.sql` — estado PENDIENTE y campos de referencia/idempotencia; reversión condicionada en `03-revertir-migracion-pagos.sql`.
5. `04-indices-restricciones.sql` — índices opcionales para reportes; comprobar equivalentes antes.
6. `05-consultas-reportes.sql` — consultas de lectura para RN-48, pagos y alertas, adaptadas desde `03-consultas.sql`.

El script alternativo `04-inventario-movimientos-pagos-reportes.sql` no se incorpora al cambio: duplica definiciones CREATE TABLE y no representa una migración incremental. Las migraciones requieren respaldo, revisión de esquema y ensayo en copia. MySQL DDL puede hacer commit implícito. La reversión de pagos se detiene si detecta datos nuevos. Ver [plan](../fase-6-desarrollo/MIGRACIONES-MYSQL.md). No ejecutar automáticamente.
