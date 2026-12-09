package com.aromaderosas.aroma_rosas_api.DTO;

import java.util.List;

public record PaginaResponse<T>(
        List<T> items,
        int pagina,
        int tamano,
        long totalElementos,
        int totalPaginas) {
}
