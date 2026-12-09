package com.aromaderosas.aroma_rosas_api.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record AdminDashboardResponse(BigDecimal ventasEntregadasHoy, long pedidosEntregadosHoy,
        long cantidadPedidos, Map<String, Long> pedidosPorEstado, long productosStockBajo,
        List<LowStockProduct> inventarioBajo, List<RecentOrder> pedidosRecientes, List<Activity> actividadReciente) {
    public record LowStockProduct(Long idProducto, String nombre, int stockActual, Integer umbralStockMinimo) { }
    public record RecentOrder(Long idPedido, String destinatario, java.time.LocalDate fechaEntrega,
            String franja, String estado) { }
    public record Activity(Long idMovimiento, Long idProducto, String producto, String tipo,
            int cantidad, LocalDateTime fecha, Long idUsuario, String responsable) { }
}
