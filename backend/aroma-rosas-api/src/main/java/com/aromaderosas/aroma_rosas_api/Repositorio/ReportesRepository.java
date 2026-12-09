package com.aromaderosas.aroma_rosas_api.Repositorio;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.aromaderosas.aroma_rosas_api.DTO.OrderStatusResponse;
import com.aromaderosas.aroma_rosas_api.DTO.SalesSummaryResponse.WeeklySales;
import com.aromaderosas.aroma_rosas_api.DTO.TopProductResponse;

@Repository
public class ReportesRepository {
    private final JdbcTemplate jdbc;
    public ReportesRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public SalesTotal salesTotal(LocalDate from, LocalDate to) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) AS pedidos, COALESCE(SUM(total), 0.00) AS vendido
                FROM pedido
                WHERE estado = 'ENTREGADO'
                  AND fecha_hora_entrega_real >= ?
                  AND fecha_hora_entrega_real < DATE_ADD(?, INTERVAL 1 DAY)
                """, (rs, row) -> new SalesTotal(rs.getLong("pedidos"), rs.getBigDecimal("vendido")),
                Date.valueOf(from), Date.valueOf(to));
    }

    public List<WeeklySales> weeklySales(LocalDate from, LocalDate to) {
        return jdbc.query("""
                SELECT DATE_SUB(DATE(fecha_hora_entrega_real),
                         INTERVAL WEEKDAY(fecha_hora_entrega_real) DAY) AS semana_inicio,
                       COUNT(*) AS pedidos, COALESCE(SUM(total), 0.00) AS vendido
                FROM pedido
                WHERE estado = 'ENTREGADO'
                  AND fecha_hora_entrega_real >= ?
                  AND fecha_hora_entrega_real < DATE_ADD(?, INTERVAL 1 DAY)
                GROUP BY semana_inicio ORDER BY semana_inicio
                """, (rs, row) -> new WeeklySales(rs.getDate("semana_inicio").toLocalDate(),
                        rs.getBigDecimal("vendido"), rs.getLong("pedidos")),
                Date.valueOf(from), Date.valueOf(to));
    }

    public List<TopProductResponse> topProducts(LocalDate from, LocalDate to, int limit) {
        return jdbc.query("""
                SELECT pr.id_producto, pr.nombre,
                       SUM(ip.cantidad) AS unidades,
                       SUM(ip.cantidad * ip.precio_unitario) AS ventas
                FROM pedido p
                JOIN item_pedido ip ON ip.id_pedido = p.id_pedido
                JOIN producto pr ON pr.id_producto = ip.id_producto
                WHERE p.estado = 'ENTREGADO'
                  AND p.fecha_hora_entrega_real >= ?
                  AND p.fecha_hora_entrega_real < DATE_ADD(?, INTERVAL 1 DAY)
                GROUP BY pr.id_producto, pr.nombre
                ORDER BY unidades DESC, pr.id_producto ASC LIMIT ?
                """, (rs, row) -> new TopProductResponse(rs.getLong("id_producto"),
                        rs.getString("nombre"), rs.getLong("unidades"), rs.getBigDecimal("ventas")),
                Date.valueOf(from), Date.valueOf(to), limit);
    }

    public List<OrderStatusResponse> orderStatuses(LocalDate from, LocalDate to) {
        return jdbc.query("""
                SELECT estado, COUNT(*) AS cantidad FROM pedido
                WHERE fecha_creacion >= ? AND fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
                GROUP BY estado ORDER BY estado
                """, (rs, row) -> new OrderStatusResponse(rs.getString("estado"), rs.getLong("cantidad")),
                Date.valueOf(from), Date.valueOf(to));
    }

    public record SalesTotal(long orders, BigDecimal amount) { }
}
