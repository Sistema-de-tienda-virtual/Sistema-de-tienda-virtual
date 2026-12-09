package com.aromaderosas.aroma_rosas_api.DTO;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record EntradaInventarioRequest(
        @NotNull(message = "La cantidad es obligatoria.")
        @Positive(message = "La cantidad debe ser mayor que cero.")
        Integer cantidad,
        @Size(max = 255, message = "El motivo no puede superar 255 caracteres.")
        String motivo) {
}
