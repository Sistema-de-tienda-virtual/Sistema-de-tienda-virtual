package com.aromaderosas.aroma_rosas_api.DTO;

import java.time.LocalDateTime;

import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario.TipoMovimiento;

public record MovimientoInventarioResponse(
        Long idMovimiento,
        Long idProducto,
        Long idUsuario,
        Long idPedido,
        TipoMovimiento tipo,
        Integer cantidad,
        LocalDateTime fecha,
        String motivo,
        Integer stockAnterior,
        Integer stockActual) {
}
