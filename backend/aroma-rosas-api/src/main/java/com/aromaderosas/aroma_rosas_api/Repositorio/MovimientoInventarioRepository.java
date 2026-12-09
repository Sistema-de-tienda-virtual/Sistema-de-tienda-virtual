package com.aromaderosas.aroma_rosas_api.Repositorio;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario.TipoMovimiento;

public interface MovimientoInventarioRepository
        extends JpaRepository<MovimientoInventario, Long> {

    Page<MovimientoInventario> findAllByIdProductoOrderByFechaDesc(
            Long idProducto,
            Pageable pageable);

    Page<MovimientoInventario> findAllByIdProductoAndTipoOrderByFechaDesc(
            Long idProducto,
            TipoMovimiento tipo,
            Pageable pageable);
}
