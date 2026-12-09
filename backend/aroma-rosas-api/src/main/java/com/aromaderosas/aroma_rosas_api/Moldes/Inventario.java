package com.aromaderosas.aroma_rosas_api.Moldes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "inventario")
public class Inventario {

    @Id
    @Column(name = "id_producto", nullable = false)
    private Long idProducto;

    @Column(name = "stock_actual", nullable = false)
    private Integer stockActual = 0;

    @Column(name = "umbral_stock_minimo")
    private Integer umbralStockMinimo;

    protected Inventario() {
    }

    public Inventario(Long idProducto, Integer stockActual, Integer umbralStockMinimo) {
        this.idProducto = idProducto;
        this.stockActual = stockActual;
        this.umbralStockMinimo = umbralStockMinimo;
    }

    public Long getIdProducto() {
        return idProducto;
    }

    public Integer getStockActual() {
        return stockActual;
    }

    public void setStockActual(Integer stockActual) {
        this.stockActual = stockActual;
    }

    public Integer getUmbralStockMinimo() {
        return umbralStockMinimo;
    }

    public void setUmbralStockMinimo(Integer umbralStockMinimo) {
        this.umbralStockMinimo = umbralStockMinimo;
    }
}
