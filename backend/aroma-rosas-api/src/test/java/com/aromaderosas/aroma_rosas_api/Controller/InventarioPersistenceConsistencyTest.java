package com.aromaderosas.aroma_rosas_api.Controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.http.MediaType;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.aromaderosas.aroma_rosas_api.Controller.InventarioController.AuthenticatedActor;
import com.aromaderosas.aroma_rosas_api.Controller.InventarioController.AuthenticatedActorProvider;
import com.aromaderosas.aroma_rosas_api.TestDatabaseFixtures;

@SpringBootTest
@AutoConfigureMockMvc
@Import(InventarioPersistenceConsistencyTest.TestActorConfiguration.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class InventarioPersistenceConsistencyTest {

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
    private ObjectMapper objectMapper;

    @Autowired
    private TestActorProvider actorProvider;

    private final List<Long> productIds = new ArrayList<>();
    private final List<Long> userIds = new ArrayList<>();
    private Long categoryId;

    private Long productId;
    private Long userId;

    @BeforeAll
    void verifyIsolatedDatasourceBeforeFixtures() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            URI uri = URI.create(connection.getMetaData().getURL().substring("jdbc:".length()));
            assertEquals("mysql", uri.getScheme());
            assertEquals(EXPECTED_HOST, uri.getHost());
            assertEquals(EXPECTED_PORT, uri.getPort());
            assertEquals("/" + EXPECTED_DATABASE, uri.getPath());
            try (Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT DATABASE(), VERSION()")) {
                assertTrue(result.next());
                assertEquals(EXPECTED_DATABASE, result.getString(1));
                assertTrue(result.getString(2).startsWith("8.0."));
            }
        }
    }

    @BeforeEach
    void createFixtures() {
        categoryId = TestDatabaseFixtures.category(jdbcTemplate);
        productId = insertGeneratedId("producto", "id_producto");
        userId = insertGeneratedId("usuario", "id_usuario");
        jdbcTemplate.update(
                "INSERT INTO inventario (id_producto, stock_actual, umbral_stock_minimo) VALUES (?, ?, ?)",
                productId, 10, 2);
        actorProvider.actor = Optional.of(new AuthenticatedActor(
                userId,
                Set.of(InventarioController.PERMISO_ENTRADA, InventarioController.PERMISO_MERMA)));
    }

    @AfterEach
    void removeFixtures() {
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
        actorProvider.actor = Optional.empty();
    }

    @Test
    void stockOverflowReturns409AndLeavesStockAndMovementHistoryUnchanged() throws Exception {
        jdbcTemplate.update(
                "UPDATE inventario SET stock_actual = ? WHERE id_producto = ?",
                Integer.MAX_VALUE - 1,
                productId);

        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cantidad\":2}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("STOCK_RANGE_CONFLICT"));

        assertEquals(Integer.MAX_VALUE - 1, readStock());
        assertEquals(0, movementCount());
    }

    @Test
    void motivoDe255CaracteresIsReturnedAndPersistedWithoutLoss() throws Exception {
        String motivo = "m".repeat(255);

        MvcResult result = mockMvc.perform(post("/api/inventario/{idProducto}/mermas", productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cantidad\":1,\"motivo\":\"" + motivo + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.motivo").value(motivo))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsByteArray());
        long idMovimiento = body.path("idMovimiento").asLong();
        String persistedMotivo = jdbcTemplate.queryForObject(
                "SELECT motivo FROM movimiento_inventario WHERE id_movimiento = ?",
                String.class,
                idMovimiento);
        assertEquals(255, persistedMotivo.length());
        assertEquals(motivo, persistedMotivo);
        assertEquals(9, readStock());
    }

    @Test
    void mysqlGeneratedDateIsPersistedAndSerializedAsLocalDateTime() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/inventario/{idProducto}/entradas", productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cantidad\":1}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fecha").isNotEmpty())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsByteArray());
        long idMovimiento = body.path("idMovimiento").asLong();
        String fechaJson = body.path("fecha").asText();
        LocalDateTime fechaHttp = LocalDateTime.parse(fechaJson);
        assertNotNull(fechaHttp);

        LocalDateTime fechaPersistida = jdbcTemplate.queryForObject(
                "SELECT fecha FROM movimiento_inventario WHERE id_movimiento = ?",
                LocalDateTime.class,
                idMovimiento);
        assertEquals(fechaPersistida, fechaHttp);
        assertEquals(11, readStock());

        // Printed into Surefire's report to preserve the actual response example without a timezone.
        System.out.println("MYSQL_GENERATED_HTTP_FECHA=" + fechaJson);
    }

    private int readStock() {
        return jdbcTemplate.queryForObject(
                "SELECT stock_actual FROM inventario WHERE id_producto = ?",
                Integer.class,
                productId);
    }

    private int movementCount() {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM movimiento_inventario WHERE id_producto = ?",
                Integer.class,
                productId);
    }

    private Long insertGeneratedId(String table, String idColumn) {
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

    @TestConfiguration(proxyBeanMethods = false)
    static class TestActorConfiguration {
        @Bean
        @Primary
        TestActorProvider testActorProvider() {
            return new TestActorProvider();
        }
    }

    static class TestActorProvider implements AuthenticatedActorProvider {
        private volatile Optional<AuthenticatedActor> actor = Optional.empty();

        @Override
        public Optional<AuthenticatedActor> actorActual() {
            return actor;
        }
    }
}
