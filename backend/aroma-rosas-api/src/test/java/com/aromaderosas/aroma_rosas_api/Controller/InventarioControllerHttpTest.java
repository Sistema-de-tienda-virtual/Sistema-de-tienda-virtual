package com.aromaderosas.aroma_rosas_api.Controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import javax.sql.DataSource;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService;
import com.aromaderosas.aroma_rosas_api.TestDatabaseFixtures;

@SpringBootTest
@AutoConfigureMockMvc
@Import(InventarioControllerHttpTest.TestActorConfiguration.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class InventarioControllerHttpTest {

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
    private TestActorProvider testActorProvider;

    @Autowired
    private InventarioService inventarioService;

    private final List<Long> productIds = new ArrayList<>();
    private final List<Long> userIds = new ArrayList<>();
    private final List<Long> orderIds = new ArrayList<>();
    private Long categoryId;

    private Long productId;
    private Long userId;

    @BeforeAll
    void verifyDatabaseTargetBeforeFixtures() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            String jdbcUrl = connection.getMetaData().getURL();
            assertTrue(jdbcUrl.startsWith("jdbc:mysql://"));
            URI uri = URI.create(jdbcUrl.substring("jdbc:".length()));
            assertEquals(EXPECTED_HOST, uri.getHost());
            assertEquals(EXPECTED_PORT, uri.getPort());
            assertEquals("/" + EXPECTED_DATABASE, uri.getPath());
            try (Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT DATABASE()")) {
                assertTrue(result.next());
                assertEquals(EXPECTED_DATABASE, result.getString(1));
            }
        }
    }

    @BeforeEach
    void createFixturesAndClearTestActor() {
        categoryId = TestDatabaseFixtures.category(jdbcTemplate);
        productId = insertId("producto", "id_producto");
        userId = insertId("usuario", "id_usuario");
        jdbcTemplate.update(
                "INSERT INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, ?, ?)",
                productId, 10, 2);
        testActorProvider.setActor(Optional.empty());
    }

    @AfterEach
    void cleanFixtures() {
        for (Long id : productIds) {
            jdbcTemplate.update("DELETE FROM movimiento_inventario WHERE id_producto = ?", id);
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
        if (categoryId != null) jdbcTemplate.update("DELETE FROM categoria WHERE id_categoria = ?", categoryId);
        productIds.clear();
        userIds.clear();
        orderIds.clear();
        testActorProvider.setActor(Optional.empty());
    }

    @Test
    void getInventoryReturnsOnlyResponseDto() throws Exception {
        grant(InventarioController.PERMISO_LECTURA);
        mockMvc.perform(get("/api/inventario/{idProducto}", productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idProducto").value(productId))
                .andExpect(jsonPath("$.stockActual").value(10))
                .andExpect(jsonPath("$.umbralStockMinimo").value(2))
                .andExpect(jsonPath("$.id_usuario").doesNotExist());
    }

    @Test
    void listInventoryReturnsPagedExistingRecords() throws Exception {
        grant(InventarioController.PERMISO_LECTURA);
        MvcResult result = mockMvc.perform(get("/api/inventario").param("page", "0").param("size", "100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").isNotEmpty())
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.tamano").value(100))
                .andReturn();
        assertTrue(result.getResponse().getContentAsString().contains("\"idProducto\":" + productId));
    }

    @Test
    void getMovementHistorySupportsTypeAndPagination() throws Exception {
        grant(InventarioController.PERMISO_ENTRADA, InventarioController.PERMISO_LECTURA);
        postJson("/api/inventario/{idProducto}/entradas", productId, "{\"cantidad\":1}")
                .andExpect(status().isCreated());
        postJson("/api/inventario/{idProducto}/entradas", productId, "{\"cantidad\":2}")
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/inventario/{idProducto}/movimientos", productId)
                        .param("page", "0").param("size", "1").param("tipo", "ENTRADA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.tamano").value(1))
                .andExpect(jsonPath("$.totalElementos").value(2))
                .andExpect(jsonPath("$.totalPaginas").value(2));
    }

    @Test
    void postEntryUsesAuthenticatedActorAndIgnoresClientActorId() throws Exception {
        grant(InventarioController.PERMISO_ENTRADA);
        String requestWithUntrustedActor = "{\"cantidad\":3,\"idUsuario\":9223372036854775807}";

        MvcResult result = postJson(
                "/api/inventario/{idProducto}/entradas", productId, requestWithUntrustedActor)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("ENTRADA"))
                .andExpect(jsonPath("$.idUsuario").value(userId))
                .andReturn();

        assertNotNull(result.getResponse().getContentAsString());
        assertEquals(13, stock(productId));
        assertEquals(1, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM movimiento_inventario WHERE id_producto=? AND id_usuario=?",
                Integer.class,
                productId,
                userId));
    }

    @Test
    void postMermaPreservesReasonAndUpdatesInventory() throws Exception {
        grant(InventarioController.PERMISO_MERMA);

        postJson("/api/inventario/{idProducto}/mermas", productId,
                "{\"cantidad\":2,\"motivo\":\"deterioro por manejo\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("MERMA"))
                .andExpect(jsonPath("$.motivo").value("deterioro por manejo"))
                .andExpect(jsonPath("$.idUsuario").value(userId));

        assertEquals(8, stock(productId));
    }

    @Test
    void beanValidationReturns400WithoutChangingStockOrMovements() throws Exception {
        grant(InventarioController.PERMISO_ENTRADA, InventarioController.PERMISO_MERMA);

        postJson("/api/inventario/{idProducto}/entradas", productId, "{\"cantidad\":0}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALIDATION_ERROR"));
        postJson("/api/inventario/{idProducto}/mermas", productId,
                "{\"cantidad\":1,\"motivo\":\"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALIDATION_ERROR"));
        postJson("/api/inventario/{idProducto}/mermas", productId,
                "{\"cantidad\":1,\"motivo\":\"" + "x".repeat(256) + "\"}")
                .andExpect(status().isBadRequest());

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void missingInventoryReturns404() throws Exception {
        grant(InventarioController.PERMISO_LECTURA);
        Long withoutInventory = insertId("producto", "id_producto");

        mockMvc.perform(get("/api/inventario/{idProducto}", withoutInventory))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("INVENTORY_NOT_FOUND"));
    }

    @Test
    void insufficientStockReturns409WithoutPartialWrites() throws Exception {
        grant(InventarioController.PERMISO_MERMA);

        postJson("/api/inventario/{idProducto}/mermas", productId,
                "{\"cantidad\":11,\"motivo\":\"vencimiento\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("INSUFFICIENT_STOCK"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void absentActorReturns401() throws Exception {
        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", productId)
                        .contentType("application/json").content("{\"cantidad\":1}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("UNAUTHENTICATED"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void missingProviderReturns503BeforeCallingService() throws Exception {
        DefaultListableBeanFactory emptyBeanFactory = new DefaultListableBeanFactory();
        InventarioController controller = new InventarioController(
                inventarioService,
                emptyBeanFactory.getBeanProvider(InventarioController.AuthenticatedActorProvider.class));
        MockMvc withoutProvider = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new InventarioExceptionHandler())
                .build();

        withoutProvider.perform(post("/api/inventario/{idProducto}/entradas", productId)
                        .contentType("application/json").content("{\"cantidad\":1}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.codigo").value("ACTOR_PROVIDER_UNAVAILABLE"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void actorWithoutPermissionReturns403() throws Exception {
        testActorProvider.setActor(Optional.of(
                new InventarioController.AuthenticatedActor(userId, Set.of("inventario:consulta"))));

        postJson("/api/inventario/{idProducto}/entradas", productId, "{\"cantidad\":1}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("FORBIDDEN"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void invalidAuthenticatedUserReferenceReturns422AndRollsBack() throws Exception {
        testActorProvider.setActor(Optional.of(new InventarioController.AuthenticatedActor(
                Long.MAX_VALUE, Set.of(InventarioController.PERMISO_ENTRADA))));

        postJson("/api/inventario/{idProducto}/entradas", productId, "{\"cantidad\":2}")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("INVALID_REFERENCE"));

        assertEquals(10, stock(productId));
        assertEquals(0, movementCount(productId));
    }

    @Test
    void unexpectedControllerFailureReturnsGeneric500() throws Exception {
        InventarioService failingService = org.mockito.Mockito.mock(InventarioService.class);
        org.mockito.Mockito.when(failingService.consultarProductoInventario(productId))
                .thenThrow(new IllegalStateException("sensitive internal detail"));
        DefaultListableBeanFactory emptyBeanFactory = new DefaultListableBeanFactory();
        MockMvc failingMvc = MockMvcBuilders.standaloneSetup(new InventarioController(
                        failingService,
                        emptyBeanFactory.getBeanProvider(
                                InventarioController.AuthenticatedActorProvider.class)))
                .setControllerAdvice(new InventarioExceptionHandler())
                .build();

        emptyBeanFactory.registerSingleton("testActorProvider",
                (InventarioController.AuthenticatedActorProvider) () -> Optional.of(
                        new InventarioController.AuthenticatedActor(
                                userId, Set.of(InventarioController.PERMISO_LECTURA))));

        failingMvc.perform(get("/api/inventario/{idProducto}", productId))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.codigo").value("INTERNAL_ERROR"))
                .andExpect(jsonPath("$.mensaje").value(
                        "Ocurrió un error inesperado al procesar la solicitud."));
    }

    private org.springframework.test.web.servlet.ResultActions postJson(
            String path,
            Long id,
            String json) throws Exception {
        return mockMvc.perform(post(path, id)
                .contentType("application/json")
                .content(json));
    }

    private void grant(String... permissions) {
        testActorProvider.setActor(Optional.of(
                new InventarioController.AuthenticatedActor(userId, Set.of(permissions))));
    }

    private Long insertId(String table, String idColumn) {
        if (!(table.equals("producto") && idColumn.equals("id_producto"))
                && !(table.equals("usuario") && idColumn.equals("id_usuario"))) {
            throw new IllegalArgumentException("Fixture table not permitted.");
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
                        throw new IllegalStateException("MySQL did not return a fixture ID.");
                    }
                    return keys.getLong(1);
                }
            }
        });
        if (table.equals("producto")) {
            productIds.add(id);
        } else {
            userIds.add(id);
        }
        return id;
    }

    private int stock(Long id) {
        return jdbcTemplate.queryForObject(
                "SELECT stock_actual FROM inventario WHERE id_producto = ?", Integer.class, id);
    }

    private int movementCount(Long id) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM movimiento_inventario WHERE id_producto = ?",
                Integer.class,
                id);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class TestActorConfiguration {
        @Bean
        @Primary
        TestActorProvider testActorProvider() {
            return new TestActorProvider();
        }
    }

    static class TestActorProvider implements InventarioController.AuthenticatedActorProvider {
        private volatile Optional<InventarioController.AuthenticatedActor> actor = Optional.empty();

        @Override
        public Optional<InventarioController.AuthenticatedActor> actorActual() {
            return actor;
        }

        void setActor(Optional<InventarioController.AuthenticatedActor> actor) {
            this.actor = actor;
        }
    }
}
