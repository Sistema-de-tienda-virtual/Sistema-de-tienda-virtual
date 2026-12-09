package com.aromaderosas.aroma_rosas_api.Controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import javax.sql.DataSource;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario;
import com.aromaderosas.aroma_rosas_api.Moldes.Inventario;
import com.aromaderosas.aroma_rosas_api.DTO.ProductoInventarioResponse;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario.TipoMovimiento;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService;
import com.aromaderosas.aroma_rosas_api.Controller.InventarioController.AuthenticatedActor;
import com.aromaderosas.aroma_rosas_api.Controller.InventarioController.AuthenticatedActorProvider;

import java.util.Optional;
import java.util.Set;

@WebMvcTest(InventarioController.class)
@Import({InventarioExceptionHandler.class, InventarioControllerValidationTest.ActorTestConfiguration.class})
class InventarioControllerValidationTest {

    private static final long PRODUCT_ID = 25L;
    private static final long USER_ID = 86L;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ApplicationContext applicationContext;

    @MockitoBean
    private InventarioService inventarioService;

    @Autowired
    private TestActorProvider actorProvider;

    @BeforeEach
    void ensureIsolatedMvcSliceAndResetActor() {
        assertEquals(0, applicationContext.getBeanNamesForType(DataSource.class).length,
                "La prueba MVC aislada no debe crear un DataSource.");
        actorProvider.actor = Optional.of(new AuthenticatedActor(
                USER_ID,
                Set.of(InventarioController.PERMISO_LECTURA, InventarioController.PERMISO_ENTRADA,
                        InventarioController.PERMISO_MERMA, InventarioController.PERMISO_UMBRAL)));
    }

    @Test
    void rejectsZeroAndNegativeProductIdsWithoutCallingService() throws Exception {
        mockMvc.perform(get("/api/inventario/0")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario/-1")).andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/0/entradas")
                        .contentType("application/json").content("{\"cantidad\":1}"))
                .andExpect(status().isBadRequest());

        verify(inventarioService, never()).consultarInventario(anyLong());
        verify(inventarioService, never()).registrarEntrada(anyLong(), anyLong(), any());
    }

    @Test
    void readEndpointsRequireInventoryReadPermission() throws Exception {
        actorProvider.actor = Optional.of(new AuthenticatedActor(USER_ID, Set.of()));

        mockMvc.perform(get("/api/inventario"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value("FORBIDDEN"));

        verify(inventarioService, never()).listarCatalogoInventario(any(), any(), anyString());
    }

    @Test
    void rejectsNonNumericAndOutOfLongProductIdsWithoutCallingService() throws Exception {
        mockMvc.perform(get("/api/inventario/no-es-numero")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario/9223372036854775808"))
                .andExpect(status().isBadRequest());

        verify(inventarioService, never()).consultarInventario(anyLong());
    }

    @Test
    void rejectsUnknownMovementTypeAndInvalidPageParametersWithoutCallingService() throws Exception {
        mockMvc.perform(get("/api/inventario/{idProducto}/movimientos", PRODUCT_ID)
                        .param("tipo", "DESCONOCIDO"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario/{idProducto}/movimientos", PRODUCT_ID)
                        .param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario/{idProducto}/movimientos", PRODUCT_ID)
                        .param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario/{idProducto}/movimientos", PRODUCT_ID)
                        .param("size", "101"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario").param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario").param("size", "101"))
                .andExpect(status().isBadRequest());

        verify(inventarioService, never()).consultarMovimientos(anyLong(), any(), any());
        verify(inventarioService, never()).listarCatalogoInventario(any(), any(), any());
    }

    @Test
    void listsInventoryWithPageMetadataAndExistingFields() throws Exception {
        when(inventarioService.listarCatalogoInventario(any(), any(), any())).thenReturn(new PageImpl<>(
                List.of(new ProductoInventarioResponse(25L, "Rosa", "Descripción", java.math.BigDecimal.TEN,
                        "ACTIVO", 2L, "Flores", java.time.LocalDate.of(2026, 1, 1), 5, 7, 3)),
                PageRequest.of(0, 20), 1));

        mockMvc.perform(get("/api/inventario"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].idProducto").value(25))
                .andExpect(jsonPath("$.items[0].nombre").value("Rosa"))
                .andExpect(jsonPath("$.items[0].categoria").value("Flores"))
                .andExpect(jsonPath("$.items[0].stockActual").value(7))
                .andExpect(jsonPath("$.items[0].umbralStockMinimo").value(3))
                .andExpect(jsonPath("$.pagina").value(0))
                .andExpect(jsonPath("$.tamano").value(20))
                .andExpect(jsonPath("$.totalElementos").value(1))
                .andExpect(jsonPath("$.totalPaginas").value(1));
    }

    @Test
    void rejectsInvalidInventorySearchAndStockFilter() throws Exception {
        mockMvc.perform(get("/api/inventario").param("stock", "INVALID"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/inventario").param("q", "x".repeat(151)))
                .andExpect(status().isBadRequest());
        verify(inventarioService, never()).listarCatalogoInventario(any(), any(), any());
    }

    @Test
    void rejectsOmittedOrNullRequiredFieldsWithoutCallingWriteMethods() throws Exception {
        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", PRODUCT_ID)
                        .contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("VALIDATION_ERROR"));
        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", PRODUCT_ID)
                        .contentType("application/json").content("{\"cantidad\":null}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json").content("{\"cantidad\":null,\"motivo\":\"daño\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json").content("{\"cantidad\":1}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json")
                        .content("{\"cantidad\":1,\"motivo\":null}"))
                .andExpect(status().isBadRequest());

        verify(inventarioService, never()).registrarEntrada(anyLong(), anyLong(), any());
        verify(inventarioService, never()).registrarMerma(anyLong(), anyLong(), any(), any());
    }

    @Test
    void rejectsMalformedJsonAndIntegerOverflowWithoutCallingWriteMethods() throws Exception {
        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", PRODUCT_ID)
                        .contentType("application/json").content("{\"cantidad\":"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json").content("not-json"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", PRODUCT_ID)
                        .contentType("application/json").content("{\"cantidad\":2147483648}"))
                .andExpect(status().isBadRequest());

        verify(inventarioService, never()).registrarEntrada(anyLong(), anyLong(), any());
        verify(inventarioService, never()).registrarMerma(anyLong(), anyLong(), any(), any());
    }

    @Test
    void acceptsMotivoWithOneCharacterAnd255CharactersUsingSimulatedService() throws Exception {
        String oneCharacter = "x";
        String maximumLength = "m".repeat(255);
        when(inventarioService.registrarMermaConSaldo(eq(PRODUCT_ID), eq(USER_ID), eq(1), anyString()))
                .thenAnswer(invocation -> new InventarioService.MovimientoInventarioRegistrado(
                        new MovimientoInventario(
                                PRODUCT_ID,
                                USER_ID,
                                null,
                                TipoMovimiento.MERMA,
                                1,
                                invocation.getArgument(3)),
                        5,
                        4));

        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json")
                        .content("{\"cantidad\":1,\"motivo\":\"x\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.motivo").value(oneCharacter))
                .andExpect(jsonPath("$.stockAnterior").value(5))
                .andExpect(jsonPath("$.stockActual").value(4));

        mockMvc.perform(post("/api/inventario/{idProducto}/mermas", PRODUCT_ID)
                        .contentType("application/json")
                        .content("{\"cantidad\":1,\"motivo\":\"" + maximumLength + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.motivo").value(maximumLength));

        verify(inventarioService).registrarMermaConSaldo(PRODUCT_ID, USER_ID, 1, oneCharacter);
        verify(inventarioService).registrarMermaConSaldo(PRODUCT_ID, USER_ID, 1, maximumLength);
    }

    @Test
    void returnsTransactionalStockSnapshotForEntryAndWaste() throws Exception {
        when(inventarioService.registrarEntradaConSaldo(PRODUCT_ID, USER_ID, 3, "Compra proveedor"))
                .thenReturn(new InventarioService.MovimientoInventarioRegistrado(
                        new MovimientoInventario(PRODUCT_ID, USER_ID, null,
                                TipoMovimiento.ENTRADA, 3, "Compra proveedor"),
                        10,
                        13));

        mockMvc.perform(post("/api/inventario/{idProducto}/entradas", PRODUCT_ID)
                        .contentType("application/json")
                        .content("{\"cantidad\":3,\"motivo\":\"Compra proveedor\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.stockAnterior").value(10))
                .andExpect(jsonPath("$.stockActual").value(13))
                .andExpect(jsonPath("$.motivo").value("Compra proveedor"));

        verify(inventarioService).registrarEntradaConSaldo(PRODUCT_ID, USER_ID, 3, "Compra proveedor");
    }

    @Test
    void thresholdUpdateRequiresAdminPermissionAndNonNegativeValue() throws Exception {
        when(inventarioService.actualizarUmbralMinimo(PRODUCT_ID, 0))
                .thenReturn(new Inventario(PRODUCT_ID, 7, 0));

        mockMvc.perform(put("/api/inventario/{idProducto}/umbral", PRODUCT_ID)
                        .contentType("application/json").content("{\"umbralStockMinimo\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idProducto").value(PRODUCT_ID))
                .andExpect(jsonPath("$.stockActual").value(7))
                .andExpect(jsonPath("$.umbralStockMinimo").value(0));

        actorProvider.actor = Optional.of(new AuthenticatedActor(USER_ID, Set.of(InventarioController.PERMISO_LECTURA)));
        mockMvc.perform(put("/api/inventario/{idProducto}/umbral", PRODUCT_ID)
                        .contentType("application/json").content("{\"umbralStockMinimo\":3}"))
                .andExpect(status().isForbidden());

        actorProvider.actor = Optional.of(new AuthenticatedActor(USER_ID, Set.of(InventarioController.PERMISO_UMBRAL)));
        mockMvc.perform(put("/api/inventario/{idProducto}/umbral", PRODUCT_ID)
                        .contentType("application/json").content("{\"umbralStockMinimo\":-1}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/inventario/{idProducto}/umbral", PRODUCT_ID)
                        .contentType("application/json").content("{\"umbralStockMinimo\":null}"))
                .andExpect(status().isBadRequest());

        verify(inventarioService).actualizarUmbralMinimo(PRODUCT_ID, 0);
        verify(inventarioService, never()).actualizarUmbralMinimo(PRODUCT_ID, -1);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class ActorTestConfiguration {
        @Bean
        TestActorProvider testActorProvider() {
            return new TestActorProvider();
        }
    }

    static class TestActorProvider implements AuthenticatedActorProvider {
        private Optional<AuthenticatedActor> actor = Optional.empty();

        @Override
        public Optional<AuthenticatedActor> actorActual() {
            return actor;
        }
    }
}
