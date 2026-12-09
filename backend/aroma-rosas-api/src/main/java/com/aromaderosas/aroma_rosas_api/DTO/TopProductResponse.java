package com.aromaderosas.aroma_rosas_api.DTO;

import java.math.BigDecimal;

public record TopProductResponse(Long idProducto, String producto, long unidadesVendidas,
        BigDecimal ventasProducto) { }
