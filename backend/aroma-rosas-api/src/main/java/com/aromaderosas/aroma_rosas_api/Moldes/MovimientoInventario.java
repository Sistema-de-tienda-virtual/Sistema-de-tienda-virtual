package com.aromaderosas.aroma_rosas_api.Moldes;

import java.time.LocalDateTime;

import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "movimiento_inventario")
public class MovimientoInventario {

    public enum TipoMovimiento {
        ENTRADA,
        VENTA,
        MERMA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_movimiento", nullable = false)
    private Long idMovimiento;

    @Column(name = "id_producto", nullable = false)
    private Long idProducto;

    @Column(name = "id_usuario", nullable = false)
    private Long idUsuario;

    @Column(name = "id_pedido")
    private Long idPedido;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false)
    private TipoMovimiento tipo;

    @Column(name = "cantidad", nullable = false)
    private Integer cantidad;

    @Generated(event = EventType.INSERT)
    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;

    @Column(name = "motivo", length = 255)
    private String motivo;

    protected MovimientoInventario() {
    }

    public MovimientoInventario(
            Long idProducto,
            Long idUsuario,
            Long idPedido,
            TipoMovimiento tipo,
            Integer cantidad,
            String motivo) {
        this.idProducto = idProducto;
        this.idUsuario = idUsuario;
        this.idPedido = idPedido;
        this.tipo = tipo;
        this.cantidad = cantidad;
        this.motivo = motivo;
    }

    public Long getIdMovimiento() {
        return idMovimiento;
    }

    public Long getIdProducto() {
        return idProducto;
    }

    public Long getIdUsuario() {
        return idUsuario;
    }

    public Long getIdPedido() {
        return idPedido;
    }

    public TipoMovimiento getTipo() {
        return tipo;
    }

    public Integer getCantidad() {
        return cantidad;
    }

    public LocalDateTime getFecha() {
        return fecha;
    }

    public String getMotivo() {
        return motivo;
    }
}
