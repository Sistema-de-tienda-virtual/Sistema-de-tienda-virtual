package com.aromaderosas.aroma_rosas_api.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Product and stock fields already persisted by producto/categoria/inventario. */
public record ProductoInventarioResponse(
        Long idProducto,
        String nombre,
        String descripcion,
        BigDecimal precio,
        String estadoProducto,
        Long idCategoria,
        String categoria,
        LocalDate fechaIngreso,
        Integer vidaUtilEstimadaDias,
        Integer stockActual,
        Integer umbralStockMinimo) {
}
