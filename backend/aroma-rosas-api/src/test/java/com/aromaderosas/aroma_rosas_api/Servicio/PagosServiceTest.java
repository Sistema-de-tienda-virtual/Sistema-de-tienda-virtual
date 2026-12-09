package com.aromaderosas.aroma_rosas_api.Servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.aromaderosas.aroma_rosas_api.DTO.CreatePendingPaymentRequest;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentRecordResponse;
import com.aromaderosas.aroma_rosas_api.Repositorio.PagosRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.PagosRepository.PageSlice;

@ExtendWith(MockitoExtension.class)
class PagosServiceTest {
    @Mock private PagosRepository repository;
    @InjectMocks private PagosService service;

    @Test
    void createsPendingPaymentWithoutChangingItsState() {
        var request = new CreatePendingPaymentRequest(51L, "TARJETA", "request-51");
        var pending = new PaymentRecordResponse(90L, 51L, new BigDecimal("25.00"), "TARJETA", "PENDIENTE",
                LocalDateTime.now());
        when(repository.createPending(51L, "TARJETA", "request-51")).thenReturn(pending);

        assertEquals("PENDIENTE", service.createPending(request).estado());
        verify(repository).createPending(51L, "TARJETA", "request-51");
    }

    @Test
    void permitsPendingAsAReadFilter() {
        when(repository.findPage(0, 10, null, null, null, "PENDIENTE", null, null))
                .thenReturn(new PageSlice(List.of(), 0));

        assertEquals(0, service.findPage(0, 10, null, null, null, "PENDIENTE", null, null).totalElementos());
    }

    @Test
    void rejectsUnknownPaymentStates() {
        assertThrows(PagosService.InvalidPaymentQueryException.class,
                () -> service.findPage(0, 10, null, null, null, "EN_PROCESO", null, null));
    }
}
