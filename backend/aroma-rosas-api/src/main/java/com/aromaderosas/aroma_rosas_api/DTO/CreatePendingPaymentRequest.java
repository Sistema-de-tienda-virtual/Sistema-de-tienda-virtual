package com.aromaderosas.aroma_rosas_api.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreatePendingPaymentRequest(
        @NotNull @Positive Long idPedido,
        @NotBlank @Pattern(regexp = "TARJETA|TRANSFERENCIA|CONTRAENTREGA") String metodo,
        @NotBlank @Size(max = 100) @Pattern(regexp = "[A-Za-z0-9._:-]+") String claveIdempotencia) { }
