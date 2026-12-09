package com.aromaderosas.aroma_rosas_api.DTO;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UmbralInventarioRequest(
        @NotNull(message = "El umbral mínimo es obligatorio.")
        @Min(value = 0, message = "El umbral mínimo no puede ser negativo.")
        Integer umbralStockMinimo) {
}
