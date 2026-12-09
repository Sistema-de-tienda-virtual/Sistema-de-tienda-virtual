package com.aromaderosas.aroma_rosas_api.DTO;

import java.math.BigDecimal;
import java.util.List;

public record PaymentSummaryResponse(long total, long aprobados, long pendientes, long rechazados,
        BigDecimal montoAprobado,
        List<PaymentRecordResponse> recientes) { }
