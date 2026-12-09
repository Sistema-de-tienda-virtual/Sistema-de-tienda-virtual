# Auditoría técnica de integración

- Base usada para integrar: `origin/main`; su avance reciente se incorporará a la rama antes de publicar.
- Backend Java/Spring Boot se añade como proyecto que no existía en `origin/main`; el código cubre inventario, movimientos, pagos, reportes y dashboards.
- Frontend: las pantallas están conectadas a las rutas modulares actuales; se conservan layouts, sesión, guardas y tokens visuales de `main`.
- Los servicios usan el cliente API común. El adaptador de errores entiende el DTO Java. No se modificó login, token, logout ni el proxy Vite.
- **Bloqueo runtime:** Vite reenvía `/api` a Node en puerto 3000, mientras Java usa 8080. Además, frontend usa Bearer token y Java cookie. Se necesita acuerdo de contrato/enrutamiento.
- Autorización Java: inventario lectura ADMINISTRADOR/EMPLEADO; entrada ADMINISTRADOR; merma ADMINISTRADOR/EMPLEADO; pagos/reportes/dashboard admin ADMINISTRADOR; resumen empleado EMPLEADO/REPARTIDOR/ADMINISTRADOR.
- Reportes y ranking cuentan solo pedidos ENTREGADO (RN-48); pagos pendientes no se suman al monto aprobado.
- La migración de pagos 03 está preparada y no ejecutada; el formulario de creación pendiente tampoco existe en UI. No hay simulador/aprobación automática.
- No se incorporan `application.properties` local, `.env`, recuperación de contraseña, credenciales ni documentos PDF/personales.
- Validación backend: test-compile offline y 24 pruebas unitarias/MVC pasaron. Build frontend bloqueado por `react-router-dom` ausente de node_modules. No se instalaron dependencias.
- No se ejecutaron pruebas de escritura en MySQL ni migraciones. Figma no se comparó.
