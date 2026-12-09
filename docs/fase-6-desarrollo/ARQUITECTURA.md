# Arquitectura de responsabilidad 4.4

## Componentes

- Frontend React/TypeScript usa el enrutador modular y los layouts de `main`.
- Backend Java/Spring Boot incorporado en `backend/aroma-rosas-api`, con controladores, servicios, DTO y repositorios JDBC/JPA.
- MySQL contiene las tablas compartidas; el módulo escribe inventario/movimientos y, una vez aprobada la migración 03, puede registrar pagos PENDIENTE. Pedido/item_pedido se leen para reportes, dashboard y cálculo del monto del pedido.
- El backend Java de ejemplo usa `localhost:8080`. Vite actualmente enruta `/api` al backend Node en `localhost:3000`; no se cambió el proxy porque sirve módulos de otros integrantes.

## Integración bloqueada

El código de pantallas usa el cliente común que envía Bearer token a `/api/auth/login`; Java usa sesión HTTP por cookie en `/api/auth/session`. Proxy y autenticación no se modificaron. Requiere acuerdo de contrato antes de afirmar que las pantallas alcanzan los endpoints Java en runtime.

## Persistencia y seguridad

- Entradas, mermas y descuento para pedido usan transacción/bloqueo para mantener inventario consistente. El descuento para pedido requiere un llamador que comparta la transacción; checkout aún no está integrado.
- Reportes y rankings aplican RN-48: solo pedidos ENTREGADO por fecha real de entrega.
- El resumen de pagos suma monto solo para APROBADO; crear PENDIENTE no simula aprobación.
- No se incorporó configuración local, secretos ni herramienta de recuperación. Ninguna migración fue ejecutada.
