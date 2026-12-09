package com.aromaderosas.aroma_rosas_api.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SalesSummaryResponse(BigDecimal totalVendido, long cantidadPedidos,
        LocalDate desde, LocalDate hasta, List<WeeklySales> ventasPorSemana) {
    public record WeeklySales(LocalDate semanaInicio, BigDecimal totalVendido, long cantidadPedidos) { }
}
