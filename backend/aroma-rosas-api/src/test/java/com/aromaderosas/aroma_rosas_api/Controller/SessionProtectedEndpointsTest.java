package com.aromaderosas.aroma_rosas_api.Controller;

import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.aromaderosas.aroma_rosas_api.DTO.PaginaResponse;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentRecordResponse;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentSummaryResponse;
import com.aromaderosas.aroma_rosas_api.DTO.SalesSummaryResponse;
import com.aromaderosas.aroma_rosas_api.DTO.AdminDashboardResponse;
import com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse;
import com.aromaderosas.aroma_rosas_api.Servicio.DashboardService;
import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;
import com.aromaderosas.aroma_rosas_api.Servicio.PagosService;
import com.aromaderosas.aroma_rosas_api.Servicio.ReportesService;

@WebMvcTest({ReportesController.class, PagosController.class, DashboardController.class})
@Import({SessionAuthorization.class, SessionAuthorizationAdvice.class, ReportingExceptionAdvice.class})
class SessionProtectedEndpointsTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReportesService reportesService;

    @MockitoBean
    private DashboardService dashboardService;

    @MockitoBean
    private PagosService pagosService;

    @Test
    void reportEndpointsRequireAdministratorSession() throws Exception {
        mockMvc.perform(get("/api/reportes/ventas").param("desde", "2026-01-01").param("hasta", "2026-12-09"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/reportes/ventas").param("desde", "2026-01-01").param("hasta", "2026-12-09")
                        .session(session("REPARTIDOR")))
                .andExpect(status().isForbidden());

        LocalDate from = LocalDate.of(2026, 1, 1);
        LocalDate to = LocalDate.of(2026, 12, 9);
        when(reportesService.sales(from, to)).thenReturn(new SalesSummaryResponse(
                BigDecimal.ZERO, 0, from, to, List.of()));
        mockMvc.perform(get("/api/reportes/ventas").param("desde", from.toString()).param("hasta", to.toString())
                        .session(session("ADMINISTRADOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidadPedidos").value(0));
    }

    @Test
    void paymentEndpointsRequireAdministratorAndUseStoredPaymentIds() throws Exception {
        mockMvc.perform(get("/api/pagos/1")).andExpect(status().isUnauthorized());

        var payment = new PaymentRecordResponse(1L, 1L, new BigDecimal("8000.00"),
                "TARJETA", "APROBADO", LocalDate.of(2026, 1, 1).atStartOfDay());
        when(pagosService.findById(1L)).thenReturn(payment);
        mockMvc.perform(get("/api/pagos/1").session(session("ADMINISTRADOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idPago").value(1))
                .andExpect(jsonPath("$.idPedido").value(1));
    }

    @Test
    void paymentSummaryExposesThePendingCount() throws Exception {
        LocalDate from = LocalDate.of(2026, 1, 1);
        LocalDate to = LocalDate.of(2026, 12, 9);
        when(pagosService.summary(from, to)).thenReturn(new PaymentSummaryResponse(
                0, 0, 0, 0, BigDecimal.ZERO, List.of()));
        mockMvc.perform(get("/api/pagos/resumen").param("desde", from.toString()).param("hasta", to.toString())
                        .session(session("ADMINISTRADOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendientes").value(0));
    }

    @Test
    void creatingPendingPaymentRequiresAdministratorRole() throws Exception {
        String body = "{\"idPedido\":1,\"metodo\":\"TARJETA\",\"claveIdempotencia\":\"request-1\"}";
        mockMvc.perform(post("/api/pagos/pendientes").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/pagos/pendientes").session(session("REPARTIDOR"))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        verify(pagosService, never()).createPending(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void dashboardEndpointsEnforceRoleAndUseSessionUserForEmployeeData() throws Exception {
        mockMvc.perform(get("/api/dashboard/admin")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dashboard/admin").session(session("REPARTIDOR")))
                .andExpect(status().isForbidden());

        when(dashboardService.admin()).thenReturn(new AdminDashboardResponse(
                BigDecimal.ZERO, 0, 0, java.util.Map.of(), 0, List.of(), List.of(), List.of()));
        mockMvc.perform(get("/api/dashboard/admin").session(session("ADMINISTRADOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidadPedidos").value(0));

        when(dashboardService.employee(7L)).thenReturn(new EmployeeDashboardResponse(
                0, 0, 0, 0, 0, 0, List.of(), List.of(), List.of()));
        mockMvc.perform(get("/api/dashboard/employee").session(session("ADMINISTRADOR")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/dashboard/employee").session(session("REPARTIDOR")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mermasHoy").value(0));
        mockMvc.perform(get("/api/dashboard/employee").session(session("EMPLEADO")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/dashboard/employee").session(session("CLIENTE")))
                .andExpect(status().isForbidden());

        verify(dashboardService, times(3)).employee(7L);
        verify(dashboardService, never()).employee(8L);
    }

    private static MockHttpSession session(String role) {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(AuthController.SESSION_USER, new AuthenticatedUser(
                7L, "Usuario de prueba", "prueba@example.test", Set.of(role)));
        return session;
    }
}
