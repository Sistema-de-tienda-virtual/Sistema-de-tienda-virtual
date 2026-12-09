# Migraciones MySQL — preparadas, no ejecutadas

Ninguno de estos archivos se ejecutó. No ejecutar en floristeria_db sin revisar el esquema, respaldo restaurable y autorización expresa. MySQL DDL puede hacer commit implícito.

## Archivos incluidos

1. docs/database/00-auditoria-esquema.sql: solo metadatos, SHOW CREATE TABLE y lecturas.
2. docs/database/01-migracion-inventario.sql: agrega timestamps nullable; el backend no depende de ellos.
3. docs/database/02-migracion-movimientos.sql: agrega saldos, observaciones y clave idempotente nullable/única; el backend actual no consume la clave.
4. docs/database/03-migracion-pagos.sql: añade PENDIENTE y columnas; requisito para POST /api/pagos/pendientes.
5. docs/database/03-revertir-migracion-pagos.sql: reversión condicionada; se detiene con pagos PENDIENTE o datos en columnas nuevas.
6. docs/database/04-indices-restricciones.sql: índices opcionales para reportes; revisar duplicados antes. No hay rollback incluido.
7. docs/database/05-consultas-reportes.sql: consultas, no migración. Ventas/ranking filtran ENTREGADO por fecha real de entrega (RN-48).

Se excluye 04-inventario-movimientos-pagos-reportes.sql: duplica CREATE TABLE IF NOT EXISTS y mezcla una propuesta de esquema completa; no sustituye las migraciones incrementales.

## Revisión antes de ejecución

Confirmar host/base y precondiciones con el script 00. Revisar 01/02 solo si se aprueban esos campos; revisar 03 antes de habilitar escritura de pagos; evaluar índices por separado. Hacer backup y ensayo en copia aislada. Este PR no ejecuta SQL.

01, 02 y 04 no tienen scripts de reversión. Retirar columnas usadas puede perder datos; retirar índices afecta rendimiento. Preparar y aprobar plan de reversión antes de producción.
