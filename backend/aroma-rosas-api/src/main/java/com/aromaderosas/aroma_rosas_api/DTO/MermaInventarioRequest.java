package com.aromaderosas.aroma_rosas_api.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record MermaInventarioRequest(
        @NotNull(message = "La cantidad es obligatoria.")
        @Positive(message = "La cantidad debe ser mayor que cero.")
        Integer cantidad,
        @NotBlank(message = "El motivo de la merma es obligatorio.")
        @Size(max = 255, message = "El motivo no puede superar 255 caracteres.")
        String motivo) {
}
