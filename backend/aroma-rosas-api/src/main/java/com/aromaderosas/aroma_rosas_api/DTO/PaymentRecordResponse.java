package com.aromaderosas.aroma_rosas_api.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentRecordResponse(Long idPago, Long idPedido, BigDecimal monto,
        String metodo, String estado, LocalDateTime fechaHora) { }
