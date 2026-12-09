package com.aromaderosas.aroma_rosas_api.Servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import javax.sql.DataSource;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import com.aromaderosas.aroma_rosas_api.Moldes.Inventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario.TipoMovimiento;
import com.aromaderosas.aroma_rosas_api.TestDatabaseFixtures;
import com.aromaderosas.aroma_rosas_api.Repositorio.MovimientoInventarioRepository;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.CantidadInvalidaException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.InventarioNoEncontradoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.MotivoInvalidoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.StockInsuficienteException;

@SpringBootTest
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class InventarioServiceMySqlTest {

    private static final String EXPECTED_HOST = "127.0.0.1";
    private static final int EXPECTED_PORT = 57391;
    private static final String EXPECTED_DATABASE = "aroma_rosas_test";

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private InventarioService inventarioService;

    @Autowired
    private MovimientoInventarioRepository movimientoRepository;

    private final List<Long> productIds = new ArrayList<>();
    private final List<Long> userIds = new ArrayList<>();
    private final List<Long> orderIds = new ArrayList<>();
    private Long categoryId;
    private Long deliverySlotId;

    private Long productId;
    private Long userId;
    private Long orderId;

    @BeforeAll
    void verifyTestDatabaseBeforeAnyWrites() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            String jdbcUrl = connection.getMetaData().getURL();
            assertTrue(jdbcUrl.startsWith("jdbc:mysql://"), "Se esperaba una conexión JDBC MySQL.");
            URI uri = URI.create(jdbcUrl.substring("jdbc:".length()));
            assertEquals(EXPECTED_HOST, uri.getHost(), "Host de pruebas distinto al autorizado.");
            assertEquals(EXPECTED_PORT, uri.getPort(), "Puerto de pruebas distinto al autorizado.");
            assertEquals("/" + EXPECTED_DATABASE, uri.getPath(),
                    "Base de pruebas distinta a la autorizada.");

            try (Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT DATABASE()")) {
                assertTrue(result.next());
                assertEquals(EXPECTED_DATABASE, result.getString(1),
                        "La conexión no apunta a la base de pruebas autorizada.");
            }
        }
        deliverySlotId = TestDatabaseFixtures.deliverySlot(jdbcTemplate);
    }

    @org.junit.jupiter.api.AfterAll
    void removeClassFixtures() {
        if (deliverySlotId != null) jdbcTemplate.update(
                "DELETE FROM franja_horaria WHERE id_franja_horaria = ?", deliverySlotId);
        if (categoryId != null) jdbcTemplate.update(
                "DELETE FROM categoria WHERE id_categoria = ?", categoryId);
    }

    @BeforeEach
    void createIsolatedFixtures() {
        categoryId = TestDatabaseFixtures.category(jdbcTemplate);
        productId = insertGeneratedId("producto", "id_producto");
        userId = insertGeneratedId("usuario", "id_usuario");
        orderId = createOrder();
        jdbcTemplate.update(
                "INSERT INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, ?, ?)",
                productId, 10, 2);
    }

    @AfterEach
    void removeIsolatedFixtures() {
        for (Long id : productIds) {
            jdbcTemplate.update("DELETE FROM movimiento_inventario WHERE id_producto = ?", id);
        }
        for (Long id : productIds) {
            jdbcTemplate.update("DELETE FROM inventario WHERE id_producto = ?", id);
        }
        for (Long id : orderIds) {
            jdbcTemplate.update("DELETE FROM pedido WHERE id_pedido = ?", id);
        }
        for (Long id : userIds) {
            jdbcTemplate.update("DELETE FROM usuario WHERE id_usuario = ?", id);
        }
        for (Long id : productIds) {
            jdbcTemplate.update("DELETE FROM producto WHERE id_producto = ?", id);
        }
        if (categoryId != null) jdbcTemplate.update(
                "DELETE FROM categoria WHERE id_categoria = ?", categoryId);
        productIds.clear();
        userIds.clear();
        orderIds.clear();
    }

    @Test
    void hu037RegistraEntradaActualizaStockYUsaFechaDeMySql() {
        MovimientoInventario movimiento = inventarioService.registrarEntrada(productId, userId, 5);

        assertEquals(15, inventarioService.consultarInventario(productId).getStockActual());
        assertEquals(TipoMovimiento.ENTRADA, movimiento.getTipo());
        assertEquals(productId, movimiento.getIdProducto());
        assertEquals(userId, movimiento.getIdUsuario());
        assertEquals(5, movimiento.getCantidad());
        assertEquals(null, movimiento.getIdPedido());
        assertNotNull(movimiento.getFecha(), "Hibernate debe recuperar el DEFAULT CURRENT_TIMESTAMP.");

        LocalDateTime fechaPersistida = jdbcTemplate.queryForObject(
                "SELECT fecha FROM movimiento_inventario WHERE id_movimiento = ?",
                LocalDateTime.class,
                movimiento.getIdMovimiento());
        assertEquals(fechaPersistida, movimiento.getFecha());
    }

    @Test
    void hu040RegistraMermaYDescuentaStock() {
        MovimientoInventario movimiento = inventarioService.registrarMerma(
                productId, userId, 3, "  deterioro  ");

        assertEquals(7, inventarioService.consultarInventario(productId).getStockActual());
        assertEquals(TipoMovimiento.MERMA, movimiento.getTipo());
        assertEquals("deterioro", movimiento.getMotivo());
        assertEquals(3, movimiento.getCantidad());
        assertEquals(null, movimiento.getIdPedido());
        assertNotNull(movimiento.getFecha());
    }

    @Test
    void consultaInventarioYHistorialPaginadoFiltradoPorTipo() {
        inventarioService.registrarEntrada(productId, userId, 1);
        inventarioService.registrarMerma(productId, userId, 1, "daño");
        inventarioService.registrarEntrada(productId, userId, 2);

        Inventario inventario = inventarioService.consultarInventario(productId);
        Page<MovimientoInventario> primeraPagina = inventarioService.consultarMovimientos(
                productId, null, PageRequest.of(0, 2));
        Page<MovimientoInventario> segundaPagina = inventarioService.consultarMovimientos(
                productId, null, PageRequest.of(1, 2));
        Page<MovimientoInventario> entradas = inventarioService.consultarMovimientos(
                productId, TipoMovimiento.ENTRADA, PageRequest.of(0, 10));

        assertEquals(12, inventario.getStockActual());
        assertEquals(3, primeraPagina.getTotalElements());
        assertEquals(2, primeraPagina.getNumberOfElements());
        assertEquals(1, segundaPagina.getNumberOfElements());
        assertEquals(2, entradas.getTotalElements());
        assertTrue(primeraPagina.getContent().get(0).getFecha()
                .compareTo(primeraPagina.getContent().get(1).getFecha()) >= 0);
    }

    @Test
    void rechazaCantidadesNoPositivasSinCambiosParciales() {
        assertThrows(CantidadInvalidaException.class,
                () -> inventarioService.registrarEntrada(productId, userId, 0));
        assertThrows(CantidadInvalidaException.class,
                () -> inventarioService.registrarEntrada(productId, userId, -1));
        assertThrows(CantidadInvalidaException.class,
                () -> inventarioService.registrarMerma(productId, userId, 0, "daño"));
        assertThrows(CantidadInvalidaException.class,
                () -> inventarioService.registrarMerma(productId, userId, -1, "daño"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void rechazaMotivosNulosVaciosYMayoresA255SinCambios() {
        assertThrows(MotivoInvalidoException.class,
                () -> inventarioService.registrarMerma(productId, userId, 1, null));
        assertThrows(MotivoInvalidoException.class,
                () -> inventarioService.registrarMerma(productId, userId, 1, "  "));
        assertThrows(MotivoInvalidoException.class,
                () -> inventarioService.registrarMerma(productId, userId, 1, "x".repeat(256)));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void rechazaMermaSuperiorAlStockSinMovimientoNiCambio() {
        assertThrows(StockInsuficienteException.class,
                () -> inventarioService.registrarMerma(productId, userId, 11, "vencimiento"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void rechazaProductoSinFilaDeInventario() {
        Long productoSinInventario = createProduct();

        assertThrows(InventarioNoEncontradoException.class,
                () -> inventarioService.registrarEntrada(productoSinInventario, userId, 1));
        assertThrows(InventarioNoEncontradoException.class,
                () -> inventarioService.consultarInventario(productoSinInventario));
        assertEquals(0, movementCount(productoSinInventario));
    }

    @Test
    void revierteStockSiFallaLaInsercionDelMovimientoPorFkDeUsuario() {
        long usuarioInexistente = Long.MAX_VALUE;

        assertThrows(DataIntegrityViolationException.class,
                () -> inventarioService.registrarEntrada(productId, usuarioInexistente, 4));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void lasClavesForaneasRechazanProductoUsuarioYPedidoInexistentes() {
        assertThrows(DataIntegrityViolationException.class,
                () -> movimientoRepository.saveAndFlush(new MovimientoInventario(
                        Long.MAX_VALUE, userId, null, TipoMovimiento.ENTRADA, 1, null)));
        assertThrows(DataIntegrityViolationException.class,
                () -> movimientoRepository.saveAndFlush(new MovimientoInventario(
                        productId, Long.MAX_VALUE, null, TipoMovimiento.ENTRADA, 1, null)));
        assertThrows(DataIntegrityViolationException.class,
                () -> movimientoRepository.saveAndFlush(new MovimientoInventario(
                        productId, userId, Long.MAX_VALUE, TipoMovimiento.VENTA, 1, null)));

        assertEquals(0, movementCount(productId));
        assertEquals(10, stock(productId));
    }

    @Test
    void pedidoConVariasLineasRegistraVentasEnUnaOperacion() {
        Long secondProductId = createProductWithInventory(8);
        Map<Long, Integer> lines = new HashMap<>();
        lines.put(secondProductId, 3);
        lines.put(productId, 4);

        List<MovimientoInventario> movements = inventarioService.descontarParaPedido(
                orderId, userId, lines);

        assertEquals(2, movements.size());
        assertEquals(6, stock(productId));
        assertEquals(5, stock(secondProductId));
        assertEquals(2, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM movimiento_inventario WHERE id_pedido = ? AND tipo = 'VENTA'",
                Integer.class,
                orderId));
        assertTrue(movements.stream().allMatch(m -> m.getIdPedido().equals(orderId)));
    }

    @Test
    void pedidoConVariasLineasInsuficientesReportaTodasSinDescontar() {
        jdbcTemplate.update("UPDATE inventario SET stock_actual = 1 WHERE id_producto = ?", productId);
        Long secondProductId = createProductWithInventory(2);
        Map<Long, Integer> lines = new HashMap<>();
        lines.put(productId, 4);
        lines.put(secondProductId, 3);

        StockInsuficienteException exception = assertThrows(StockInsuficienteException.class,
                () -> inventarioService.descontarParaPedido(orderId, userId, lines));

        assertEquals(2, exception.getFaltantes().size());
        assertEquals(productId, exception.getFaltantes().get(0).idProducto());
        assertEquals(1, exception.getFaltantes().get(0).disponible());
        assertEquals(4, exception.getFaltantes().get(0).solicitado());
        assertEquals(secondProductId, exception.getFaltantes().get(1).idProducto());
        assertEquals(1, stock(productId));
        assertEquals(2, stock(secondProductId));
        assertEquals(0, movementCount(productId));
        assertEquals(0, movementCount(secondProductId));
    }

    @Test
    void bloqueoPesimistaSerializaDescuentosConcurrentes() throws Exception {
        jdbcTemplate.update("UPDATE inventario SET stock_actual = 5 WHERE id_producto = ?", productId);
        Long secondOrderId = createOrder();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = executor.submit(() -> concurrentSale(orderId, ready, start));
            Future<Boolean> second = executor.submit(() -> concurrentSale(secondOrderId, ready, start));
            assertTrue(ready.await(5, TimeUnit.SECONDS), "Los dos hilos no quedaron listos.");
            start.countDown();

            boolean firstSucceeded = first.get(15, TimeUnit.SECONDS);
            boolean secondSucceeded = second.get(15, TimeUnit.SECONDS);
            assertTrue(firstSucceeded ^ secondSucceeded,
                    "Exactamente una venta debe consumir el stock concurrente disponible.");
            assertEquals(1, stock(productId));
            assertEquals(1, movementCount(productId));
        } finally {
            start.countDown();
            executor.shutdownNow();
            assertTrue(executor.awaitTermination(5, TimeUnit.SECONDS));
        }
    }

    private boolean concurrentSale(Long idPedido, CountDownLatch ready, CountDownLatch start)
            throws InterruptedException {
        ready.countDown();
        if (!start.await(5, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Se agotó la espera para iniciar la operación concurrente.");
        }
        try {
            inventarioService.descontarParaPedido(idPedido, userId, Map.of(productId, 4));
            return true;
        } catch (StockInsuficienteException exception) {
            return false;
        }
    }

    private Long createProductWithInventory(int stock) {
        Long id = createProduct();
        jdbcTemplate.update(
                "INSERT INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, ?, ?)",
                id, stock, 1);
        return id;
    }

    private Long createProduct() {
        return insertGeneratedId("producto", "id_producto");
    }

    private Long createOrder() {
        Long id = TestDatabaseFixtures.order(jdbcTemplate, userId, deliverySlotId);
        orderIds.add(id);
        return id;
    }

    private Long insertGeneratedId(String table, String idColumn) {
        if (!(table.equals("producto") && idColumn.equals("id_producto"))
                && !(table.equals("usuario") && idColumn.equals("id_usuario"))) {
            throw new IllegalArgumentException("Fixture SQL no permitido.");
        }
        Long id = table.equals("producto")
                ? TestDatabaseFixtures.product(jdbcTemplate, categoryId)
                : TestDatabaseFixtures.user(jdbcTemplate);
        if (table.equals("producto")) {
            productIds.add(id);
        } else if (table.equals("usuario")) {
            userIds.add(id);
        }
        return id;
    }

    private int stock(Long id) {
        return jdbcTemplate.queryForObject(
                "SELECT stock_actual FROM inventario WHERE id_producto = ?", Integer.class, id);
    }

    private int movementCount(Long idProducto) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM movimiento_inventario WHERE id_producto = ?",
                Integer.class,
                idProducto);
    }
}
