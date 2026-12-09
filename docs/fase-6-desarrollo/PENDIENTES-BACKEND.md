# Pendientes y límites del backend 4.4

- **Contrato frontend/backend:** el frontend de main usa /api/auth/login, Bearer token y proxy Node en localhost:3000; Java expone sesión por cookie en /api/auth/session y se ejecuta como servicio separado. Acordar contrato/enrutamiento. Esta rama no cambia autenticación, sesión de main ni Vite proxy.
- **Checkout e inventario:** InventarioService.descontarParaPedido existe y usa la transacción del llamador, pero no hay checkout que lo invoque. No se modificaron carrito ni checkout.
- **Pagos pendientes:** el backend registra solo PENDIENTE con clave idempotente; requiere migración 03, no ejecutada. No hay formulario de selección/creación, simulador ni aprobación automática.
- **Movimientos:** el esquema no persiste saldo anterior/posterior ni clave idempotente; la respuesta de la operación muestra saldos calculados mientras conserva el bloqueo.
- **Asignación:** el esquema asigna entregas mediante pedido.id_repartidor; no asigna tareas de preparación.
- No se ejecutaron migraciones ni pruebas con escrituras en MySQL. Ver MIGRACIONES-MYSQL.md.
