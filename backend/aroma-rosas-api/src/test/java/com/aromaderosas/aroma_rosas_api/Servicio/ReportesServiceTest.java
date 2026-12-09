package com.aromaderosas.aroma_rosas_api.Servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.aromaderosas.aroma_rosas_api.Repositorio.ReportesRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.ReportesRepository.SalesTotal;

class ReportesServiceTest {
    private static final LocalDate FROM = LocalDate.of(2026, 1, 1);
    private static final LocalDate TO = LocalDate.of(2026, 1, 31);

    @Test
    void returnsZeroSalesAndEmptyWeeksWhenPeriodHasNoDeliveredOrders() {
        ReportesRepository repository = mock(ReportesRepository.class);
        when(repository.salesTotal(FROM, TO)).thenReturn(new SalesTotal(0, BigDecimal.ZERO));
        when(repository.weeklySales(FROM, TO)).thenReturn(List.of());
        ReportesService service = new ReportesService(repository);

        var response = service.sales(FROM, TO);

        assertEquals(BigDecimal.ZERO, response.totalVendido());
        assertEquals(0, response.cantidadPedidos());
        assertEquals(List.of(), response.ventasPorSemana());
    }

    @Test
    void rejectsNullReversedAndOverlongPeriodsBeforeQuerying() {
        ReportesRepository repository = mock(ReportesRepository.class);
        ReportesService service = new ReportesService(repository);

        assertThrows(ReportesService.InvalidReportRequestException.class,
                () -> service.sales(null, TO));
        assertThrows(ReportesService.InvalidReportRequestException.class,
                () -> service.orderStatuses(TO, FROM));
        assertThrows(ReportesService.InvalidReportRequestException.class,
                () -> service.topProducts(FROM, FROM.plusDays(733), 10));
        verifyNoInteractions(repository);
    }

    @Test
    void rejectsInvalidRankingLimitAndAcceptsBoundaries() {
        ReportesRepository repository = mock(ReportesRepository.class);
        ReportesService service = new ReportesService(repository);
        when(repository.topProducts(FROM, TO, 1)).thenReturn(List.of());
        when(repository.topProducts(FROM, TO, 100)).thenReturn(List.of());

        assertThrows(ReportesService.InvalidReportRequestException.class,
                () -> service.topProducts(FROM, TO, 0));
        assertThrows(ReportesService.InvalidReportRequestException.class,
                () -> service.topProducts(FROM, TO, 101));
        assertEquals(List.of(), service.topProducts(FROM, TO, 1));
        assertEquals(List.of(), service.topProducts(FROM, TO, 100));
        verify(repository).topProducts(FROM, TO, 1);
        verify(repository).topProducts(FROM, TO, 100);
    }
}
