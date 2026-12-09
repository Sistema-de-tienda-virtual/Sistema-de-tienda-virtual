# AD30 — Inventario

- **Referencia oficial:** Especificación textual; Figma no comparado.
- **Rol:** ADMINISTRADOR y EMPLEADO para lectura.
- **Objetivo/datos:** Existencias y niveles desde producto/categoría/inventario; búsqueda, filtro de stock, paginación y acciones.
- **Endpoint/servicio:** GET /api/inventario; InventarioService.
- **Estados:** Carga, error, vacío; respuesta paginada.
- **Evidencia:** Componente y API implementados; pruebas unitarias/MVC sin escritura pasaron. Runtime bloqueado porque Vite dirige /api a Node:3000 y Java usa 8080 con otra sesión.
- **Límite:** La lectura real requiere resolver proxy/sesión. Las pruebas que escriben stock no se ejecutaron.
