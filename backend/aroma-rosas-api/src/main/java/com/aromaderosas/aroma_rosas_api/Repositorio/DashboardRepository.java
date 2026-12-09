package com.aromaderosas.aroma_rosas_api.Repositorio;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.aromaderosas.aroma_rosas_api.DTO.AdminDashboardResponse.Activity;
import com.aromaderosas.aroma_rosas_api.DTO.AdminDashboardResponse.LowStockProduct;
import com.aromaderosas.aroma_rosas_api.DTO.AdminDashboardResponse.RecentOrder;
import com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse.AssignedDelivery;

@Repository
public class DashboardRepository {
    private final JdbcTemplate jdbc;
    public DashboardRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public SalesToday salesToday() {
        return jdbc.queryForObject("""
                SELECT COUNT(*) pedidos, COALESCE(SUM(total),0.00) vendido
                FROM pedido WHERE estado='ENTREGADO'
                  AND fecha_hora_entrega_real >= CURDATE()
                  AND fecha_hora_entrega_real < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
                """, (rs, row) -> new SalesToday(rs.getLong("pedidos"), rs.getBigDecimal("vendido")));
    }

    public Map<String, Long> orderCounts() {
        return jdbc.query("SELECT estado,COUNT(*) cantidad FROM pedido GROUP BY estado", rs -> {
            java.util.Map<String, Long> values = new java.util.LinkedHashMap<>();
            while (rs.next()) values.put(rs.getString("estado"), rs.getLong("cantidad"));
            return Map.copyOf(values);
        });
    }

    public long lowStockCount() {
        Long count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM inventario
                WHERE stock_actual > 0 AND umbral_stock_minimo IS NOT NULL
                  AND stock_actual <= umbral_stock_minimo
                """, Long.class);
        return count == null ? 0 : count;
    }

    public List<LowStockProduct> lowStockProducts(int limit) {
        return jdbc.query("""
                SELECT p.id_producto,p.nombre,i.stock_actual,i.umbral_stock_minimo
                FROM inventario i JOIN producto p ON p.id_producto=i.id_producto
                WHERE i.stock_actual > 0 AND i.umbral_stock_minimo IS NOT NULL
                  AND i.stock_actual <= i.umbral_stock_minimo
                ORDER BY i.stock_actual ASC,p.nombre ASC LIMIT ?
                """, (rs, row) -> new LowStockProduct(rs.getLong("id_producto"),rs.getString("nombre"),
                        rs.getInt("stock_actual"),rs.getObject("umbral_stock_minimo", Integer.class)), limit);
    }

    public List<RecentOrder> recentOrders() {
        return jdbc.query("""
                SELECT p.id_pedido,p.nombre_destinatario,p.fecha_entrega,
                       CONCAT(TIME_FORMAT(f.hora_inicio,'%H:%i'),' - ',TIME_FORMAT(f.hora_fin,'%H:%i')) franja,
                       p.estado
                FROM pedido p JOIN franja_horaria f ON f.id_franja_horaria=p.id_franja_horaria
                ORDER BY p.fecha_creacion DESC,p.id_pedido DESC LIMIT 10
                """, (rs, row) -> new RecentOrder(rs.getLong("id_pedido"),rs.getString("nombre_destinatario"),
                        rs.getDate("fecha_entrega") == null ? null : rs.getDate("fecha_entrega").toLocalDate(),
                        rs.getString("franja"),rs.getString("estado")));
    }

    public long orderCount(String status) {
        Long count = jdbc.queryForObject("SELECT COUNT(*) FROM pedido WHERE estado=?", Long.class, status);
        return count == null ? 0 : count;
    }

    public long wasteCountTodayForUser(long userId) {
        Long count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM movimiento_inventario
                WHERE id_usuario=? AND tipo='MERMA'
                  AND fecha >= CURDATE() AND fecha < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
                """, Long.class, userId);
        return count == null ? 0 : count;
    }

    public List<com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse.LowStockProduct>
            employeeLowStockProducts(int limit) {
        return jdbc.query("""
                SELECT p.id_producto,p.nombre,i.stock_actual,i.umbral_stock_minimo
                FROM inventario i JOIN producto p ON p.id_producto=i.id_producto
                WHERE i.stock_actual > 0 AND i.umbral_stock_minimo IS NOT NULL
                  AND i.stock_actual <= i.umbral_stock_minimo
                ORDER BY i.stock_actual ASC,p.nombre ASC LIMIT ?
                """, (rs, row) -> new com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse.LowStockProduct(
                        rs.getLong("id_producto"),rs.getString("nombre"),rs.getInt("stock_actual"),
                        rs.getObject("umbral_stock_minimo", Integer.class)), limit);
    }

    public List<com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse.Activity>
            employeeRecentActivity(long userId) {
        return jdbc.query("""
                SELECT m.id_movimiento,m.id_producto,p.nombre,m.tipo,m.cantidad,m.fecha
                FROM movimiento_inventario m JOIN producto p ON p.id_producto=m.id_producto
                WHERE m.id_usuario=?
                ORDER BY m.fecha DESC,m.id_movimiento DESC LIMIT 5
                """, (rs, row) -> new com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse.Activity(
                        rs.getLong("id_movimiento"),rs.getLong("id_producto"),rs.getString("nombre"),
                        rs.getString("tipo"),rs.getInt("cantidad"),rs.getTimestamp("fecha").toLocalDateTime()),
                userId);
    }

    public List<Activity> recentActivity() {
        return jdbc.query("""
                SELECT m.id_movimiento,m.id_producto,p.nombre,m.tipo,m.cantidad,m.fecha,
                       m.id_usuario,u.nombre AS responsable
                FROM movimiento_inventario m
                JOIN producto p ON p.id_producto=m.id_producto
                JOIN usuario u ON u.id_usuario=m.id_usuario
                ORDER BY m.fecha DESC,m.id_movimiento DESC LIMIT 10
                """, (rs, row) -> new Activity(rs.getLong("id_movimiento"), rs.getLong("id_producto"),
                        rs.getString("nombre"), rs.getString("tipo"), rs.getInt("cantidad"),
                        rs.getTimestamp("fecha").toLocalDateTime(), rs.getLong("id_usuario"),
                        rs.getString("responsable")));
    }

    public EmployeeDeliveries employeeDeliveries(long userId) {
        Long inTransit = jdbc.queryForObject("""
                SELECT COUNT(*) FROM pedido WHERE id_repartidor=? AND estado='EN_CAMINO'
                """, Long.class, userId);
        Long deliveredToday = jdbc.queryForObject("""
                SELECT COUNT(*) FROM pedido WHERE id_repartidor=? AND estado='ENTREGADO'
                  AND fecha_hora_entrega_real >= CURDATE()
                  AND fecha_hora_entrega_real < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
                """, Long.class, userId);
        List<AssignedDelivery> orders = jdbc.query("""
                SELECT p.id_pedido,p.nombre_destinatario,p.fecha_entrega,
                       CONCAT(TIME_FORMAT(f.hora_inicio,'%H:%i'),' - ',TIME_FORMAT(f.hora_fin,'%H:%i')) franja,
                       p.estado
                FROM pedido p JOIN franja_horaria f ON f.id_franja_horaria=p.id_franja_horaria
                WHERE p.id_repartidor=? AND p.estado IN ('EN_CAMINO','ENTREGADO')
                ORDER BY (p.estado='EN_CAMINO') DESC,p.fecha_entrega DESC,p.id_pedido DESC LIMIT 20
                """, (rs, row) -> new AssignedDelivery(rs.getLong("id_pedido"),
                        rs.getString("nombre_destinatario"), rs.getDate("fecha_entrega").toLocalDate(),
                        rs.getString("franja"), rs.getString("estado")), userId);
        return new EmployeeDeliveries(inTransit == null ? 0 : inTransit,
                deliveredToday == null ? 0 : deliveredToday, orders);
    }

    public record SalesToday(long orders, BigDecimal amount) { }
    public record EmployeeDeliveries(long inTransit, long deliveredToday, List<AssignedDelivery> orders) { }
}
