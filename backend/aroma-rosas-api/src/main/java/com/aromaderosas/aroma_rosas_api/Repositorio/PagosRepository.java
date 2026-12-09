package com.aromaderosas.aroma_rosas_api.Repositorio;

import java.sql.Date;
import java.sql.Timestamp;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.PreparedStatementCreator;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

import com.aromaderosas.aroma_rosas_api.DTO.PaymentRecordResponse;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentSummaryResponse;

@Repository
public class PagosRepository {
    private static final String SELECT = "SELECT id_pago,id_pedido,monto,metodo,estado,fecha_hora FROM pago";
    private final JdbcTemplate jdbc;
    public PagosRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public PaymentSummaryResponse summary(LocalDate from, LocalDate to) {
        var counts = jdbc.queryForObject("""
                SELECT COUNT(*) total,
                       COALESCE(SUM(estado='APROBADO'),0) aprobados,
                       COALESCE(SUM(estado='PENDIENTE'),0) pendientes,
                       COALESCE(SUM(estado='RECHAZADO'),0) rechazados,
                       COALESCE(SUM(CASE WHEN estado='APROBADO' THEN monto ELSE 0 END),0.00) monto
                FROM pago WHERE fecha_hora >= ? AND fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)
                """, (rs, row) -> new SummaryCounts(rs.getLong("total"), rs.getLong("aprobados"),
                        rs.getLong("pendientes"), rs.getLong("rechazados"), rs.getBigDecimal("monto")),
                Date.valueOf(from), Date.valueOf(to));
        return new PaymentSummaryResponse(counts.total(), counts.approved(), counts.pending(), counts.rejected(),
                counts.amount(), recent(from, to, 5));
    }

    public PaymentRecordResponse createPending(long orderId, String method, String idempotencyKey) {
        OrderPaymentInfo order;
        try {
            order = jdbc.queryForObject("SELECT total,estado FROM pedido WHERE id_pedido = ? FOR UPDATE",
                    (rs, row) -> new OrderPaymentInfo(rs.getBigDecimal("total"), rs.getString("estado")), orderId);
        } catch (org.springframework.dao.EmptyResultDataAccessException exception) {
            throw new PaymentOrderNotFoundException(orderId);
        }
        java.math.BigDecimal amount = order.total();
        if (amount == null || amount.signum() <= 0) {
            throw new InvalidPaymentDataException("El pedido no tiene un total válido para registrar el pago.");
        }
        if ("CANCELADO".equals(order.status())) {
            throw new InvalidPaymentDataException("No se puede registrar un pago para un pedido cancelado.");
        }

        List<PaymentRecordResponse> existing = jdbc.query(
                SELECT + " WHERE clave_idempotencia = ? FOR UPDATE",
                (rs, row) -> mapPayment(rs.getLong("id_pago"), rs.getLong("id_pedido"),
                        rs.getBigDecimal("monto"), rs.getString("metodo"), rs.getString("estado"),
                        rs.getTimestamp("fecha_hora")), idempotencyKey);
        if (!existing.isEmpty()) {
            PaymentRecordResponse record = existing.getFirst();
            if (record.idPedido() != orderId || record.monto().compareTo(amount) != 0
                    || !record.metodo().equals(method)) {
                throw new IdempotencyConflictException();
            }
            return record;
        }

        var keyHolder = new GeneratedKeyHolder();
        PreparedStatementCreator insert = connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO pago (id_pedido,monto,metodo,estado,clave_idempotencia)
                    VALUES (?,?,?,'PENDIENTE',?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, orderId);
            statement.setBigDecimal(2, amount);
            statement.setString(3, method);
            statement.setString(4, idempotencyKey);
            return statement;
        };
        try {
            jdbc.update(insert, keyHolder);
        } catch (DuplicateKeyException exception) {
            throw new IdempotencyConflictException();
        }
        Number id = keyHolder.getKey();
        if (id == null) throw new IllegalStateException("MySQL no devolvió el ID del pago.");
        return findById(id.longValue()).orElseThrow(() -> new IllegalStateException("No se encontró el pago creado."));
    }

    public List<PaymentRecordResponse> recent(LocalDate from, LocalDate to, int limit) {
        return jdbc.query(SELECT + " WHERE fecha_hora >= ? AND fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)"
                        + " ORDER BY fecha_hora DESC,id_pago DESC LIMIT ?",
                (rs, row) -> mapPayment(rs.getLong("id_pago"), rs.getLong("id_pedido"),
                        rs.getBigDecimal("monto"), rs.getString("metodo"), rs.getString("estado"),
                        rs.getTimestamp("fecha_hora")), Date.valueOf(from), Date.valueOf(to), limit);
    }

    public PageSlice findPage(int page, int size, Long orderId, Long paymentId, Long quickSearch, String status,
            LocalDate from, LocalDate to) {
        Filter filter = filter(orderId, paymentId, quickSearch, status, from, to);
        var args = new ArrayList<>(filter.args());
        Long count = jdbc.queryForObject("SELECT COUNT(*) FROM pago" + filter.sql(), Long.class,
                args.toArray());
        args.add(size);
        args.add((long) page * size);
        var records = jdbc.query(SELECT + filter.sql() + " ORDER BY fecha_hora DESC,id_pago DESC LIMIT ? OFFSET ?",
                (rs, row) -> mapPayment(rs.getLong("id_pago"), rs.getLong("id_pedido"),
                        rs.getBigDecimal("monto"), rs.getString("metodo"), rs.getString("estado"),
                        rs.getTimestamp("fecha_hora")), args.toArray());
        long total = count == null ? 0 : count;
        return new PageSlice(records, total);
    }

    public Optional<PaymentRecordResponse> findById(long id) {
        return jdbc.query(SELECT + " WHERE id_pago = ?", (rs, row) -> mapPayment(rs.getLong("id_pago"),
                rs.getLong("id_pedido"), rs.getBigDecimal("monto"), rs.getString("metodo"),
                rs.getString("estado"), rs.getTimestamp("fecha_hora")), id).stream().findFirst();
    }

    private static Filter filter(Long orderId, Long paymentId, Long quickSearch, String status, LocalDate from, LocalDate to) {
        StringBuilder sql = new StringBuilder(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (orderId != null) { sql.append(" AND id_pedido = ?"); args.add(orderId); }
        if (paymentId != null) { sql.append(" AND id_pago = ?"); args.add(paymentId); }
        if (quickSearch != null) { sql.append(" AND (id_pedido = ? OR id_pago = ?)"); args.add(quickSearch); args.add(quickSearch); }
        if (status != null) { sql.append(" AND estado = ?"); args.add(status); }
        if (from != null) { sql.append(" AND fecha_hora >= ?"); args.add(Date.valueOf(from)); }
        if (to != null) { sql.append(" AND fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)"); args.add(Date.valueOf(to)); }
        return new Filter(sql.toString(), args);
    }

    private static PaymentRecordResponse mapPayment(Long id, Long orderId, java.math.BigDecimal amount,
            String method, String status, Timestamp timestamp) {
        return new PaymentRecordResponse(id, orderId, amount, method, status,
                timestamp == null ? null : timestamp.toLocalDateTime());
    }

    public record PageSlice(List<PaymentRecordResponse> items, long total) { }
    private record SummaryCounts(long total, long approved, long pending, long rejected,
            java.math.BigDecimal amount) { }
    private record OrderPaymentInfo(java.math.BigDecimal total, String status) { }
    private record Filter(String sql, List<Object> args) { }

    public static class PaymentOrderNotFoundException extends RuntimeException {
        public PaymentOrderNotFoundException(long orderId) { super("No existe el pedido " + orderId + "."); }
    }
    public static class InvalidPaymentDataException extends RuntimeException {
        public InvalidPaymentDataException(String message) { super(message); }
    }
    public static class IdempotencyConflictException extends RuntimeException {
        public IdempotencyConflictException() { super("La clave de idempotencia ya se usó con otros datos."); }
    }
}
