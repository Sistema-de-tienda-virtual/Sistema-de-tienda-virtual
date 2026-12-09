package com.aromaderosas.aroma_rosas_api.Repositorio;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import com.aromaderosas.aroma_rosas_api.DTO.OrderStatusResponse;
import com.aromaderosas.aroma_rosas_api.DTO.TopProductResponse;

class ReportesRepositoryTest {
    @Test
    void topProductsQueryOnlyCountsDeliveredOrdersByActualDeliveryDate() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.query(contains("JOIN item_pedido"), any(RowMapper.class), any(Object[].class)))
                .thenReturn(List.<TopProductResponse>of());
        ReportesRepository repository = new ReportesRepository(jdbc);

        repository.topProducts(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31), 10);

        ArgumentCaptor<String> sql = ArgumentCaptor.forClass(String.class);
        verify(jdbc).query(sql.capture(), any(RowMapper.class), any(Object[].class));
        assertTrue(sql.getValue().contains("p.estado = 'ENTREGADO'"));
        assertTrue(sql.getValue().contains("p.fecha_hora_entrega_real"));
        assertTrue(sql.getValue().contains("LIMIT ?"));
    }

    @Test
    void statusCountsRemainOperationalAndIndependentFromSalesDeliveryFilter() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.query(contains("GROUP BY estado"), any(RowMapper.class), any(Object[].class)))
                .thenReturn(List.<OrderStatusResponse>of());
        ReportesRepository repository = new ReportesRepository(jdbc);

        repository.orderStatuses(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31));

        ArgumentCaptor<String> sql = ArgumentCaptor.forClass(String.class);
        verify(jdbc).query(sql.capture(), any(RowMapper.class), any(Object[].class));
        assertTrue(sql.getValue().contains("fecha_creacion"));
        assertFalse(sql.getValue().contains("ENTREGADO"));
        assertFalse(sql.getValue().contains("fecha_hora_entrega_real"));
    }
}
