package com.aromaderosas.aroma_rosas_api.DTO;

import java.util.Map;

public record ApiErrorResponse(
        String codigo,
        String mensaje,
        Map<String, String> erroresDeCampo) {
}
