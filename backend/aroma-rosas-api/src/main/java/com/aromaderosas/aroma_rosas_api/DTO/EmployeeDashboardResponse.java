package com.aromaderosas.aroma_rosas_api.DTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record EmployeeDashboardResponse(long pedidosPorPrepararEnTienda,
        long pedidosEnPreparacionEnTienda, long entregasEnCamino,
        long entregadasHoy, long productosStockBajo, long mermasHoy,
        List<LowStockProduct> inventarioBajo, List<Activity> actividadReciente,
        List<AssignedDelivery> entregasAsignadas) {
    public record LowStockProduct(Long idProducto, String nombre, int stockActual, Integer umbralStockMinimo) { }
    public record Activity(Long idMovimiento, Long idProducto, String producto, String tipo,
            int cantidad, LocalDateTime fecha) { }
    public record AssignedDelivery(Long idPedido, String destinatario, LocalDate fechaEntrega,
            String franja, String estado) { }
}
