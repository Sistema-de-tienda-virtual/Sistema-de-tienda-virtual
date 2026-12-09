package com.aromaderosas.aroma_rosas_api.Servicio;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.aromaderosas.aroma_rosas_api.Moldes.Inventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario.TipoMovimiento;
import com.aromaderosas.aroma_rosas_api.DTO.ProductoInventarioResponse;
import com.aromaderosas.aroma_rosas_api.Repositorio.InventarioRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.MovimientoInventarioRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.ProductoInventarioRepository;

@Service
public class InventarioService {

    private final InventarioRepository inventarioRepository;
    private final MovimientoInventarioRepository movimientoInventarioRepository;
    private final ProductoInventarioRepository productoInventarioRepository;

    public InventarioService(
            InventarioRepository inventarioRepository,
            MovimientoInventarioRepository movimientoInventarioRepository,
            ProductoInventarioRepository productoInventarioRepository) {
        this.inventarioRepository = inventarioRepository;
        this.movimientoInventarioRepository = movimientoInventarioRepository;
        this.productoInventarioRepository = productoInventarioRepository;
    }

    @Transactional(readOnly = true)
    public Inventario consultarInventario(Long idProducto) {
        validarIdentificador(idProducto, "idProducto");
        return inventarioRepository.findById(idProducto)
                .orElseThrow(() -> new InventarioNoEncontradoException(idProducto));
    }

    @Transactional(readOnly = true)
    public Page<Inventario> listarInventario(Pageable pageable) {
        Objects.requireNonNull(pageable, "pageable no puede ser null");
        return inventarioRepository.findAllByOrderByIdProductoAsc(pageable);
    }

    @Transactional(readOnly = true)
    public Page<ProductoInventarioResponse> listarCatalogoInventario(
            Pageable pageable,
            String query,
            String stockFilter) {
        Objects.requireNonNull(pageable, "pageable no puede ser null");
        String queryNormalizada = query == null ? "" : query.trim();
        if (queryNormalizada.length() > 150) {
            throw new FiltroInventarioInvalidoException("La búsqueda no puede superar 150 caracteres.");
        }
        String filtro = stockFilter == null || stockFilter.isBlank()
                ? "ALL" : stockFilter.trim().toUpperCase(java.util.Locale.ROOT);
        if (!List.of("ALL", "AVAILABLE", "LOW", "EMPTY").contains(filtro)) {
            throw new FiltroInventarioInvalidoException("El filtro de inventario no es válido.");
        }
        List<ProductoInventarioResponse> items = productoInventarioRepository.findPage(
                pageable, queryNormalizada, filtro);
        long total = productoInventarioRepository.count(queryNormalizada, filtro);
        return new PageImpl<>(items, pageable, total);
    }

    @Transactional(readOnly = true)
    public ProductoInventarioResponse consultarProductoInventario(Long idProducto) {
        validarIdentificador(idProducto, "idProducto");
        return productoInventarioRepository.findByProductId(idProducto)
                .orElseThrow(() -> new InventarioNoEncontradoException(idProducto));
    }

    @Transactional
    public Inventario actualizarUmbralMinimo(Long idProducto, Integer umbralMinimo) {
        validarIdentificador(idProducto, "idProducto");
        if (umbralMinimo == null || umbralMinimo < 0) {
            throw new UmbralStockInvalidoException();
        }
        Inventario inventario = bloquearInventario(idProducto);
        inventario.setUmbralStockMinimo(umbralMinimo);
        return inventario;
    }

    @Transactional(readOnly = true)
    public Page<MovimientoInventario> consultarMovimientos(
            Long idProducto,
            TipoMovimiento tipo,
            Pageable pageable) {
        validarIdentificador(idProducto, "idProducto");
        Objects.requireNonNull(pageable, "pageable no puede ser null");

        if (!inventarioRepository.existsById(idProducto)) {
            throw new InventarioNoEncontradoException(idProducto);
        }

        if (tipo == null) {
            return movimientoInventarioRepository
                    .findAllByIdProductoOrderByFechaDesc(idProducto, pageable);
        }
        return movimientoInventarioRepository
                .findAllByIdProductoAndTipoOrderByFechaDesc(idProducto, tipo, pageable);
    }

    @Transactional
    public MovimientoInventario registrarEntrada(
            Long idProducto,
            Long idUsuario,
            Integer cantidad) {
        return registrarEntradaConSaldo(idProducto, idUsuario, cantidad).movimiento();
    }

    @Transactional
    public MovimientoInventarioRegistrado registrarEntradaConSaldo(
            Long idProducto,
            Long idUsuario,
            Integer cantidad) {
        return registrarEntradaConSaldo(idProducto, idUsuario, cantidad, null);
    }

    @Transactional
    public MovimientoInventarioRegistrado registrarEntradaConSaldo(
            Long idProducto,
            Long idUsuario,
            Integer cantidad,
            String motivo) {
        validarIdentificador(idProducto, "idProducto");
        validarIdentificador(idUsuario, "idUsuario");
        validarCantidad(cantidad);
        String motivoValidado = motivo == null ? null : validarMotivoEntrada(motivo);

        Inventario inventario = bloquearInventario(idProducto);
        int stockAnterior = obtenerStock(inventario);
        int nuevoStock = sumarStock(inventario.getStockActual(), cantidad);
        inventario.setStockActual(nuevoStock);

        MovimientoInventario movimiento = new MovimientoInventario(
                idProducto,
                idUsuario,
                null,
                TipoMovimiento.ENTRADA,
                cantidad,
                motivoValidado);
        return new MovimientoInventarioRegistrado(
                movimientoInventarioRepository.save(movimiento), stockAnterior, nuevoStock);
    }

    @Transactional
    public MovimientoInventario registrarMerma(
            Long idProducto,
            Long idUsuario,
            Integer cantidad,
            String motivo) {
        return registrarMermaConSaldo(idProducto, idUsuario, cantidad, motivo).movimiento();
    }

    @Transactional
    public MovimientoInventarioRegistrado registrarMermaConSaldo(
            Long idProducto,
            Long idUsuario,
            Integer cantidad,
            String motivo) {
        validarIdentificador(idProducto, "idProducto");
        validarIdentificador(idUsuario, "idUsuario");
        validarCantidad(cantidad);
        String motivoValidado = validarMotivo(motivo);

        Inventario inventario = bloquearInventario(idProducto);
        int stockActual = obtenerStock(inventario);
        if (cantidad > stockActual) {
            throw new StockInsuficienteException(idProducto, stockActual, cantidad);
        }

        int nuevoStock = stockActual - cantidad;
        inventario.setStockActual(nuevoStock);
        MovimientoInventario movimiento = new MovimientoInventario(
                idProducto,
                idUsuario,
                null,
                TipoMovimiento.MERMA,
                cantidad,
                motivoValidado);
        return new MovimientoInventarioRegistrado(
                movimientoInventarioRepository.save(movimiento), stockActual, nuevoStock);
    }

    public record MovimientoInventarioRegistrado(
            MovimientoInventario movimiento,
            int stockAnterior,
            int stockActual) {
    }

    /**
     * Descuenta todas las líneas de un pedido como una única operación de inventario.
     * El módulo de pedidos debe invocarlo dentro de su propia transacción de confirmación.
     */
    @Transactional
    public List<MovimientoInventario> descontarParaPedido(
            Long idPedido,
            Long idUsuario,
            Map<Long, Integer> cantidadesPorProducto) {
        validarIdentificador(idPedido, "idPedido");
        validarIdentificador(idUsuario, "idUsuario");
        if (cantidadesPorProducto == null || cantidadesPorProducto.isEmpty()) {
            throw new SolicitudPedidoInvalidaException(
                    "El pedido debe contener al menos un producto.");
        }

        Map<Long, Integer> cantidadesOrdenadas = new LinkedHashMap<>();
        cantidadesPorProducto.entrySet().stream()
                .sorted(Map.Entry.comparingByKey(Comparator.nullsFirst(Comparator.naturalOrder())))
                .forEach(entry -> {
                    validarIdentificador(entry.getKey(), "idProducto");
                    validarCantidad(entry.getValue());
                    cantidadesOrdenadas.put(entry.getKey(), entry.getValue());
                });

        Map<Long, Inventario> inventariosBloqueados = new LinkedHashMap<>();
        for (Long idProducto : cantidadesOrdenadas.keySet()) {
            inventariosBloqueados.put(idProducto, bloquearInventario(idProducto));
        }

        List<StockInsuficienteDetalle> faltantes = new ArrayList<>();
        for (Map.Entry<Long, Integer> linea : cantidadesOrdenadas.entrySet()) {
            int stockActual = obtenerStock(inventariosBloqueados.get(linea.getKey()));
            if (linea.getValue() > stockActual) {
                faltantes.add(new StockInsuficienteDetalle(
                        linea.getKey(), stockActual, linea.getValue()));
            }
        }
        if (!faltantes.isEmpty()) {
            throw new StockInsuficienteException(faltantes);
        }

        List<MovimientoInventario> movimientos = new ArrayList<>();
        for (Map.Entry<Long, Integer> linea : cantidadesOrdenadas.entrySet()) {
            Inventario inventario = inventariosBloqueados.get(linea.getKey());
            inventario.setStockActual(obtenerStock(inventario) - linea.getValue());
            movimientos.add(new MovimientoInventario(
                    linea.getKey(),
                    idUsuario,
                    idPedido,
                    TipoMovimiento.VENTA,
                    linea.getValue(),
                    null));
        }

        return movimientoInventarioRepository.saveAll(movimientos);
    }

    private Inventario bloquearInventario(Long idProducto) {
        return inventarioRepository.findByIdProductoForUpdate(idProducto)
                .orElseThrow(() -> new InventarioNoEncontradoException(idProducto));
    }

    private int obtenerStock(Inventario inventario) {
        if (inventario == null || inventario.getStockActual() == null
                || inventario.getStockActual() < 0) {
            throw new InventarioInconsistenteException();
        }
        return inventario.getStockActual();
    }

    private int sumarStock(Integer stockActual, Integer cantidad) {
        int stock = obtenerStockPorValor(stockActual);
        try {
            return Math.addExact(stock, cantidad);
        } catch (ArithmeticException exception) {
            throw new StockFueraDeRangoException(exception);
        }
    }

    private int obtenerStockPorValor(Integer stockActual) {
        if (stockActual == null || stockActual < 0) {
            throw new InventarioInconsistenteException();
        }
        return stockActual;
    }

    private void validarCantidad(Integer cantidad) {
        if (cantidad == null || cantidad <= 0) {
            throw new CantidadInvalidaException();
        }
    }

    private void validarIdentificador(Long identificador, String nombre) {
        if (identificador == null || identificador <= 0) {
            throw new IdentificadorInvalidoException(nombre);
        }
    }

    private String validarMotivo(String motivo) {
        if (motivo == null || motivo.isBlank()) {
            throw new MotivoInvalidoException();
        }
        String motivoNormalizado = motivo.trim();
        if (motivoNormalizado.length() > 255) {
            throw new MotivoInvalidoException();
        }
        return motivoNormalizado;
    }

    private String validarMotivoEntrada(String motivo) {
        String motivoNormalizado = motivo.trim();
        if (motivoNormalizado.isEmpty() || motivoNormalizado.length() > 255) {
            throw new MotivoEntradaInvalidoException();
        }
        return motivoNormalizado;
    }

    public static class InventarioException extends RuntimeException {
        protected InventarioException(String message) {
            super(message);
        }

        protected InventarioException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    public static final class IdentificadorInvalidoException extends InventarioException {
        public IdentificadorInvalidoException(String nombre) {
            super(nombre + " debe ser un entero positivo.");
        }
    }

    public static final class CantidadInvalidaException extends InventarioException {
        public CantidadInvalidaException() {
            super("La cantidad debe ser un entero positivo.");
        }
    }

    public static final class UmbralStockInvalidoException extends InventarioException {
        public UmbralStockInvalidoException() {
            super("El umbral mínimo es obligatorio y debe ser un entero mayor o igual a cero.");
        }
    }

    public static final class MotivoInvalidoException extends InventarioException {
        public MotivoInvalidoException() {
            super("El motivo de la merma es obligatorio y no puede superar 255 caracteres.");
        }
    }

    public static final class MotivoEntradaInvalidoException extends InventarioException {
        public MotivoEntradaInvalidoException() {
            super("El motivo de la entrada, cuando se informa, no puede estar vacío ni superar 255 caracteres.");
        }
    }

    public static final class InventarioNoEncontradoException extends InventarioException {
        public InventarioNoEncontradoException(Long idProducto) {
            super("No existe inventario para el producto " + idProducto + ".");
        }
    }

    public record StockInsuficienteDetalle(Long idProducto, int disponible, int solicitado) {
    }

    public static final class StockInsuficienteException extends InventarioException {
        private final List<StockInsuficienteDetalle> faltantes;

        public StockInsuficienteException(Long idProducto, int disponible, int solicitado) {
            this(List.of(new StockInsuficienteDetalle(idProducto, disponible, solicitado)));
        }

        public StockInsuficienteException(List<StockInsuficienteDetalle> faltantes) {
            super(formatearFaltantes(faltantes));
            this.faltantes = List.copyOf(faltantes);
        }

        public List<StockInsuficienteDetalle> getFaltantes() {
            return faltantes;
        }

        private static String formatearFaltantes(List<StockInsuficienteDetalle> faltantes) {
            return faltantes.stream()
                    .map(f -> "Producto " + f.idProducto() + ": disponible " + f.disponible()
                            + ", solicitado " + f.solicitado() + ".")
                    .collect(java.util.stream.Collectors.joining(" ", "Stock insuficiente. ", ""));
        }
    }

    public static final class StockFueraDeRangoException extends InventarioException {
        public StockFueraDeRangoException(Throwable cause) {
            super("La entrada excede el rango permitido para stock_actual.", cause);
        }
    }

    public static final class InventarioInconsistenteException extends InventarioException {
        public InventarioInconsistenteException() {
            super("El registro de inventario contiene un stock inválido.");
        }
    }

    public static final class SolicitudPedidoInvalidaException extends InventarioException {
        public SolicitudPedidoInvalidaException(String message) {
            super(message);
        }
    }

    public static final class FiltroInventarioInvalidoException extends InventarioException {
        public FiltroInventarioInvalidoException(String message) {
            super(message);
        }
    }
}
