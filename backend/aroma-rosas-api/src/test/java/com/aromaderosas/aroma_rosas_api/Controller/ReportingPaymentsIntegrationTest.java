package com.aromaderosas.aroma_rosas_api.Controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.net.URI;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.Set;

import javax.sql.DataSource;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import com.aromaderosas.aroma_rosas_api.TestDatabaseFixtures;
import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ReportingPaymentsIntegrationTest {
    private static final String EXPECTED_HOST = "127.0.0.1";
    private static final int EXPECTED_PORT = 57391;
    private static final String EXPECTED_DATABASE = "aroma_rosas_test";

    @Autowired private DataSource dataSource;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mockMvc;

    private Long categoryId;
    private Long productId;
    private Long userId;
    private Long slotId;
    private Long deliveredOrderId;
    private Long pendingOrderId;
    private Long approvedPaymentId;

    @BeforeAll
    void verifyIsolatedMySqlTargetBeforeFixtures() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            URI uri = URI.create(connection.getMetaData().getURL().substring("jdbc:".length()));
            org.junit.jupiter.api.Assertions.assertEquals("mysql", uri.getScheme());
            org.junit.jupiter.api.Assertions.assertEquals(EXPECTED_HOST, uri.getHost());
            org.junit.jupiter.api.Assertions.assertEquals(EXPECTED_PORT, uri.getPort());
            org.junit.jupiter.api.Assertions.assertEquals("/" + EXPECTED_DATABASE, uri.getPath());
            try (Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT DATABASE()")) {
                org.junit.jupiter.api.Assertions.assertTrue(result.next());
                org.junit.jupiter.api.Assertions.assertEquals(EXPECTED_DATABASE, result.getString(1));
            }
        }
    }

    @BeforeEach
    void createPersistedReportAndPaymentFixtures() {
        categoryId = TestDatabaseFixtures.category(jdbc);
        productId = TestDatabaseFixtures.product(jdbc, categoryId);
        userId = TestDatabaseFixtures.user(jdbc);
        slotId = TestDatabaseFixtures.deliverySlot(jdbc);
        deliveredOrderId = TestDatabaseFixtures.order(jdbc, userId, slotId);
        pendingOrderId = TestDatabaseFixtures.order(jdbc, userId, slotId);

        jdbc.update("UPDATE pedido SET total=? WHERE id_pedido=?", new BigDecimal("25.00"), pendingOrderId);
        jdbc.update("UPDATE pedido SET total=?, estado='ENTREGADO', fecha_hora_entrega_real=CURRENT_TIMESTAMP WHERE id_pedido=?",
                new BigDecimal("40.00"), deliveredOrderId);
        jdbc.update("INSERT INTO item_pedido (id_pedido,id_producto,cantidad,precio_unitario) VALUES (?,?,?,?)",
                deliveredOrderId, productId, 2, new BigDecimal("20.00"));
        jdbc.update("INSERT INTO pago (id_pedido,monto,metodo,estado) VALUES (?,?,?,?)",
                deliveredOrderId, new BigDecimal("40.00"), "TARJETA", "APROBADO");
        approvedPaymentId = jdbc.queryForObject(
                "SELECT id_pago FROM pago WHERE id_pedido=? AND estado='APROBADO' ORDER BY id_pago DESC LIMIT 1",
                Long.class, deliveredOrderId);
        jdbc.update("INSERT INTO pago (id_pedido,monto,metodo,estado) VALUES (?,?,?,?)",
                deliveredOrderId, new BigDecimal("5.00"), "TRANSFERENCIA", "RECHAZADO");
    }

    @AfterEach
    void removePersistedFixtures() {
        if (deliveredOrderId != null && pendingOrderId != null) {
            jdbc.update("DELETE FROM pago WHERE id_pedido IN (?,?)", deliveredOrderId, pendingOrderId);
            jdbc.update("DELETE FROM item_pedido WHERE id_pedido IN (?,?)", deliveredOrderId, pendingOrderId);
            jdbc.update("DELETE FROM pedido WHERE id_pedido IN (?,?)", deliveredOrderId, pendingOrderId);
        }
        if (userId != null) jdbc.update("DELETE FROM usuario WHERE id_usuario=?", userId);
        if (productId != null) jdbc.update("DELETE FROM producto WHERE id_producto=?", productId);
        if (categoryId != null) jdbc.update("DELETE FROM categoria WHERE id_categoria=?", categoryId);
        if (slotId != null) jdbc.update("DELETE FROM franja_horaria WHERE id_franja_horaria=?", slotId);
    }

    @Test
    void reportsAndPaymentReadApisReturnPersistedResultsAndEnforceRn48() throws Exception {
        LocalDate today = LocalDate.now();
        String dateRange = "?desde=" + today + "&hasta=" + today;
        MockHttpSession adminSession = new MockHttpSession();
        adminSession.setAttribute(AuthController.SESSION_USER,
                new AuthenticatedUser(userId, "Admin de prueba", "admin-test@example.invalid",
                        Set.of("ADMINISTRADOR")));

        String pendingRequest = """
                {"idPedido":%d,"metodo":"TARJETA","claveIdempotencia":"payment-test-%d"}
                """.formatted(pendingOrderId, pendingOrderId);
        mockMvc.perform(post("/api/pagos/pendientes").session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON).content(pendingRequest))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idPedido").value(pendingOrderId))
                .andExpect(jsonPath("$.monto").value(25.0))
                .andExpect(jsonPath("$.estado").value("PENDIENTE"));
        mockMvc.perform(post("/api/pagos/pendientes").session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON).content(pendingRequest))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("PENDIENTE"));

        mockMvc.perform(get("/api/reportes/ventas" + dateRange).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVendido").value(40.0))
                .andExpect(jsonPath("$.cantidadPedidos").value(1))
                .andExpect(jsonPath("$.ventasPorSemana[0].cantidadPedidos").value(1));

        mockMvc.perform(get("/api/reportes/productos-mas-vendidos" + dateRange).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idProducto").value(productId))
                .andExpect(jsonPath("$[0].unidadesVendidas").value(2))
                .andExpect(jsonPath("$[0].ventasProducto").value(40.0));

        mockMvc.perform(get("/api/reportes/pedidos-por-estado" + dateRange).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.estado == 'ENTREGADO')].cantidad").value(org.hamcrest.Matchers.contains(1)))
                .andExpect(jsonPath("$[?(@.estado == 'CONFIRMADO')].cantidad").value(org.hamcrest.Matchers.contains(1)));

        mockMvc.perform(get("/api/pagos/resumen" + dateRange).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.aprobados").value(1))
                .andExpect(jsonPath("$.pendientes").value(1))
                .andExpect(jsonPath("$.rechazados").value(1))
                .andExpect(jsonPath("$.montoAprobado").value(40.0));

        mockMvc.perform(get("/api/pagos").param("q", deliveredOrderId.toString()).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElementos").value(2))
                .andExpect(jsonPath("$.items[0].idPedido").value(deliveredOrderId));

        mockMvc.perform(get("/api/pagos").param("estado", "PENDIENTE").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElementos").value(1))
                .andExpect(jsonPath("$.items[0].estado").value("PENDIENTE"));

        mockMvc.perform(get("/api/pagos").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElementos").value(3))
                .andExpect(jsonPath("$.items[?(@.estado == 'PENDIENTE')].estado")
                        .value(org.hamcrest.Matchers.contains("PENDIENTE")))
                .andExpect(jsonPath("$.items[?(@.estado == 'APROBADO')].estado")
                        .value(org.hamcrest.Matchers.contains("APROBADO")))
                .andExpect(jsonPath("$.items[?(@.estado == 'RECHAZADO')].estado")
                        .value(org.hamcrest.Matchers.contains("RECHAZADO")));

        mockMvc.perform(get("/api/pagos/{idPago}", approvedPaymentId).session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idPago").value(approvedPaymentId))
                .andExpect(jsonPath("$.estado").value("APROBADO"));
    }
}
