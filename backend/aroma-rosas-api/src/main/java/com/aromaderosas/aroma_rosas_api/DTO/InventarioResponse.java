package com.aromaderosas.aroma_rosas_api.DTO;

public record InventarioResponse(
        Long idProducto,
        Integer stockActual,
        Integer umbralStockMinimo) {
}
