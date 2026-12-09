package com.aromaderosas.aroma_rosas_api.Repositorio;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Pageable;

import com.aromaderosas.aroma_rosas_api.DTO.ProductoInventarioResponse;

@Repository
public class ProductoInventarioRepository {

    private static final String FROM_AND_FILTER = """
            FROM inventario i
            JOIN producto p ON p.id_producto = i.id_producto
            JOIN categoria c ON c.id_categoria = p.id_categoria
            WHERE (? = '' OR LOCATE(LOWER(?), LOWER(p.nombre)) > 0
                   OR CAST(p.id_producto AS CHAR) = ?)
              AND (? = 'ALL'
                   OR (? = 'EMPTY' AND i.stock_actual = 0)
                   OR (? = 'LOW' AND i.stock_actual > 0
                       AND i.umbral_stock_minimo IS NOT NULL
                       AND i.stock_actual <= i.umbral_stock_minimo)
                   OR (? = 'AVAILABLE' AND i.stock_actual > 0
                       AND (i.umbral_stock_minimo IS NULL
                            OR i.stock_actual > i.umbral_stock_minimo)))
            """;

    private static final String SELECT_COLUMNS = """
            SELECT p.id_producto AS idProducto,
                   p.nombre AS nombre,
                   p.descripcion AS descripcion,
                   p.precio AS precio,
                   p.estado AS estadoProducto,
                   c.id_categoria AS idCategoria,
                   c.nombre AS categoria,
                   p.fecha_ingreso AS fechaIngreso,
                   p.vida_util_estimada_dias AS vidaUtilEstimadaDias,
                   i.stock_actual AS stockActual,
                   i.umbral_stock_minimo AS umbralStockMinimo
            """;

    private static final RowMapper<ProductoInventarioResponse> ROW_MAPPER =
            ProductoInventarioRepository::mapRow;

    private final JdbcTemplate jdbcTemplate;

    public ProductoInventarioRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<ProductoInventarioResponse> findPage(
            Pageable pageable,
            String query,
            String stockFilter) {
        String sql = SELECT_COLUMNS + FROM_AND_FILTER
                + " ORDER BY p.nombre ASC, p.id_producto ASC LIMIT ? OFFSET ?";
        return jdbcTemplate.query(sql, ROW_MAPPER,
                query, query, query, stockFilter, stockFilter, stockFilter, stockFilter,
                pageable.getPageSize(), pageable.getOffset());
    }

    public long count(String query, String stockFilter) {
        String sql = "SELECT COUNT(*) " + FROM_AND_FILTER;
        Long count = jdbcTemplate.queryForObject(sql, Long.class,
                query, query, query, stockFilter, stockFilter, stockFilter, stockFilter);
        return count == null ? 0 : count;
    }

    public Optional<ProductoInventarioResponse> findByProductId(Long productId) {
        String sql = SELECT_COLUMNS + """
                FROM inventario i
                JOIN producto p ON p.id_producto = i.id_producto
                JOIN categoria c ON c.id_categoria = p.id_categoria
                WHERE i.id_producto = ?
                """;
        return jdbcTemplate.query(sql, ROW_MAPPER, productId).stream().findFirst();
    }

    private static ProductoInventarioResponse mapRow(ResultSet resultSet, int rowNum)
            throws SQLException {
        java.sql.Date fechaIngreso = resultSet.getDate("fechaIngreso");
        return new ProductoInventarioResponse(
                resultSet.getLong("idProducto"),
                resultSet.getString("nombre"),
                resultSet.getString("descripcion"),
                resultSet.getBigDecimal("precio"),
                resultSet.getString("estadoProducto"),
                resultSet.getLong("idCategoria"),
                resultSet.getString("categoria"),
                fechaIngreso == null ? null : fechaIngreso.toLocalDate(),
                resultSet.getObject("vidaUtilEstimadaDias", Integer.class),
                resultSet.getInt("stockActual"),
                resultSet.getObject("umbralStockMinimo", Integer.class));
    }
}
