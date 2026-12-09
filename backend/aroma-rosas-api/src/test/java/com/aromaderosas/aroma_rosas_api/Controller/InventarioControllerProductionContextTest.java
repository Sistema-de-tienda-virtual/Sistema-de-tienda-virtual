package com.aromaderosas.aroma_rosas_api.Controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import javax.sql.DataSource;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService;
import com.aromaderosas.aroma_rosas_api.TestDatabaseFixtures;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class InventarioControllerProductionContextTest {

    private static final String EXPECTED_HOST = "127.0.0.1";
    private static final int EXPECTED_PORT = 57391;
    private static final String EXPECTED_DATABASE = "aroma_rosas_test";

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ApplicationContext applicationContext;

    @MockitoSpyBean
    private InventarioService inventarioService;

    private final List<Long> productIds = new ArrayList<>();
    private final List<Long> userIds = new ArrayList<>();
    private Long categoryId;
    private Long productId;
    private Long userId;
    private Integer initialStock;
    private List<MovementSnapshot> initialMovements;

    @BeforeAll
    void verifyProductionContextAndDatabaseTargetBeforeFixtures() throws Exception {
        assertTrue(applicationContext.getBeanProvider(
                InventarioController.AuthenticatedActorProvider.class).getIfAvailable()
                instanceof SessionAuthenticatedActorProvider,
                "El actor debe resolverse desde la sesión real.");

        try (Connection connection = dataSource.getConnection()) {
            String jdbcUrl = connection.getMetaData().getURL();
            assertTrue(jdbcUrl.startsWith("jdbc:mysql://"), "La URL debe ser MySQL.");
            URI uri = URI.create(jdbcUrl.substring("jdbc:".length()));
            assertEquals(EXPECTED_HOST, uri.getHost(), "Host distinto al autorizado.");
            assertEquals(EXPECTED_PORT, uri.getPort(), "Puerto distinto al autorizado.");
            assertEquals("/" + EXPECTED_DATABASE, uri.getPath(), "Base distinta a la autorizada.");
            try (Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT DATABASE()")) {
                assertTrue(result.next());
                assertEquals(EXPECTED_DATABASE, result.getString(1));
            }
        }
    }

    @BeforeEach
    void createFixturesAndCaptureInitialState() {
        categoryId = TestDatabaseFixtures.category(jdbcTemplate);
        productId = insertGeneratedId("producto", "id_producto");
        userId = insertGeneratedId("usuario", "id_usuario");
        initialStock = 37;
        jdbcTemplate.update(
                "INSERT INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, ?, ?)",
                productId, initialStock, 5);
        jdbcTemplate.update(
                "INSERT INTO movimiento_inventario "
                        + "(id_producto, id_usuario, id_pedido, tipo, cantidad, motivo) "
                        + "VALUES (?, ?, NULL, 'ENTRADA', ?, ?)",
                productId, userId, 3, "fixture inicial");
        initialMovements = loadMovementHistory(productId);
        assertEquals(1, initialMovements.size(), "Fixture inicial de historial incompleto.");
        clearInvocations(inventarioService);
    }

    @AfterEach
    void cleanFixtures() {
        for (Long id : productIds) {
            jdbcTemplate.update("DELETE FROM movimiento_inventario WHERE id_producto = ?", id);
            jdbcTemplate.update("DELETE FROM inventario WHERE id_producto = ?", id);
        }
        for (Long id : userIds) {
            jdbcTemplate.update("DELETE FROM usuario WHERE id_usuario = ?", id);
        }
        for (Long id : productIds) {
            jdbcTemplate.update("DELETE FROM producto WHERE id_producto = ?", id);
        }
        if (categoryId != null) jdbcTemplate.update("DELETE FROM categoria WHERE id_categoria = ?", categoryId);
        productIds.clear();
        userIds.clear();
    }

    @Test
    void entradasAndMermasRequireSessionWithoutCallingServiceOrChangingDatabase() throws Exception {
        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", productId)
                        .contentType("application/json")
                        .content("{\"cantidad\":4}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("UNAUTHENTICATED"));

        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", productId)
                        .contentType("application/json")
                        .content("{\"cantidad\":2,\"motivo\":\"prueba sin proveedor\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("UNAUTHENTICATED"));

        verify(inventarioService, never()).registrarEntrada(anyLong(), anyLong(), any());
        verify(inventarioService, never()).registrarMerma(anyLong(), anyLong(), any(), any());

        assertEquals(initialStock, stock(productId), "El stock cambió pese al 503.");
        assertEquals(initialMovements, loadMovementHistory(productId),
                "El historial cambió pese al 503.");
    }

    private Long insertGeneratedId(String table, String idColumn) {
        if (!(table.equals("producto") && idColumn.equals("id_producto"))
                && !(table.equals("usuario") && idColumn.equals("id_usuario"))) {
            throw new IllegalArgumentException("Tabla fixture no autorizada.");
        }
        Long id;
        if (table.equals("producto")) id = TestDatabaseFixtures.product(jdbcTemplate, categoryId);
        else if (table.equals("usuario")) id = TestDatabaseFixtures.user(jdbcTemplate);
        else id = jdbcTemplate.execute((Connection connection) -> {
            try (PreparedStatement statement = connection.prepareStatement(
                    "INSERT INTO " + table + " () VALUES ()", Statement.RETURN_GENERATED_KEYS)) {
                statement.executeUpdate();
                try (ResultSet keys = statement.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new IllegalStateException("MySQL no devolvió un ID para el fixture.");
                    }
                    return keys.getLong(1);
                }
            }
        });
        assertNotNull(id);
        if (table.equals("producto")) {
            productIds.add(id);
        } else {
            userIds.add(id);
        }
        return id;
    }

    private Integer stock(Long id) {
        return jdbcTemplate.queryForObject(
                "SELECT stock_actual FROM inventario WHERE id_producto = ?", Integer.class, id);
    }

    private List<MovementSnapshot> loadMovementHistory(Long id) {
        return jdbcTemplate.query(
                "SELECT id_movimiento, id_producto, id_usuario, id_pedido, tipo, cantidad, fecha, motivo "
                        + "FROM movimiento_inventario WHERE id_producto = ? ORDER BY id_movimiento",
                (result, row) -> new MovementSnapshot(
                        result.getLong("id_movimiento"),
                        result.getLong("id_producto"),
                        result.getLong("id_usuario"),
                        result.getObject("id_pedido", Long.class),
                        result.getString("tipo"),
                        result.getInt("cantidad"),
                        result.getObject("fecha", LocalDateTime.class),
                        result.getString("motivo")),
                id);
    }

    private record MovementSnapshot(
            Long idMovimiento,
            Long idProducto,
            Long idUsuario,
            Long idPedido,
            String tipo,
            Integer cantidad,
            LocalDateTime fecha,
            String motivo) {
    }
}
