package com.aromaderosas.aroma_rosas_api.Repositorio;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.aromaderosas.aroma_rosas_api.Moldes.Inventario;

public interface InventarioRepository extends JpaRepository<Inventario, Long> {

    Page<Inventario> findAllByOrderByIdProductoAsc(Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Inventario i where i.idProducto = :idProducto")
    Optional<Inventario> findByIdProductoForUpdate(@Param("idProducto") Long idProducto);
}
