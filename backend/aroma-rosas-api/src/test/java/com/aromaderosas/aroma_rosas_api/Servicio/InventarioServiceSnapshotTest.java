package com.aromaderosas.aroma_rosas_api.Servicio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;

import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.aromaderosas.aroma_rosas_api.Moldes.Inventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario;
import com.aromaderosas.aroma_rosas_api.Repositorio.InventarioRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.MovimientoInventarioRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.ProductoInventarioRepository;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.StockInsuficienteException;

class InventarioServiceSnapshotTest {
    private static final long PRODUCT_ID = 8L;
    private static final long USER_ID = 4L;

    @Test
    void entryReturnsBeforeAndAfterFromLockedInventory() {
        var inventoryRepository = mock(InventarioRepository.class);
        var movementRepository = mock(MovimientoInventarioRepository.class);
        var productRepository = mock(ProductoInventarioRepository.class);
        Inventario inventory = new Inventario(PRODUCT_ID, 9, 2);
        when(inventoryRepository.findByIdProductoForUpdate(PRODUCT_ID)).thenReturn(Optional.of(inventory));
        when(movementRepository.save(any(MovimientoInventario.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        var service = new InventarioService(inventoryRepository, movementRepository, productRepository);

        var result = service.registrarEntradaConSaldo(PRODUCT_ID, USER_ID, 3);

        assertEquals(9, result.stockAnterior());
        assertEquals(12, result.stockActual());
        assertEquals(12, inventory.getStockActual());
    }

    @Test
    void entryPreservesTrimmedOptionalReasonInMovement() {
        var inventoryRepository = mock(InventarioRepository.class);
        var movementRepository = mock(MovimientoInventarioRepository.class);
        var productRepository = mock(ProductoInventarioRepository.class);
        when(inventoryRepository.findByIdProductoForUpdate(PRODUCT_ID))
                .thenReturn(Optional.of(new Inventario(PRODUCT_ID, 9, 2)));
        when(movementRepository.save(any(MovimientoInventario.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        var service = new InventarioService(inventoryRepository, movementRepository, productRepository);

        service.registrarEntradaConSaldo(PRODUCT_ID, USER_ID, 3, "  Recepción proveedor  ");

        var movement = org.mockito.ArgumentCaptor.forClass(MovimientoInventario.class);
        verify(movementRepository).save(movement.capture());
        assertNotNull(movement.getValue());
        assertEquals("Recepción proveedor", movement.getValue().getMotivo());
    }

    @Test
    void wasteReturnsBeforeAndAfterFromLockedInventory() {
        var inventoryRepository = mock(InventarioRepository.class);
        var movementRepository = mock(MovimientoInventarioRepository.class);
        var productRepository = mock(ProductoInventarioRepository.class);
        Inventario inventory = new Inventario(PRODUCT_ID, 9, 2);
        when(inventoryRepository.findByIdProductoForUpdate(PRODUCT_ID)).thenReturn(Optional.of(inventory));
        when(movementRepository.save(any(MovimientoInventario.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        var service = new InventarioService(inventoryRepository, movementRepository, productRepository);

        var result = service.registrarMermaConSaldo(PRODUCT_ID, USER_ID, 4, "deterioro");

        assertEquals(9, result.stockAnterior());
        assertEquals(5, result.stockActual());
        assertEquals(5, inventory.getStockActual());
    }

    @Test
    void updatesThresholdOnLockedInventoryWithoutChangingStock() {
        var inventoryRepository = mock(InventarioRepository.class);
        var movementRepository = mock(MovimientoInventarioRepository.class);
        var productRepository = mock(ProductoInventarioRepository.class);
        Inventario inventory = new Inventario(PRODUCT_ID, 6, null);
        when(inventoryRepository.findByIdProductoForUpdate(PRODUCT_ID)).thenReturn(Optional.of(inventory));
        var service = new InventarioService(inventoryRepository, movementRepository, productRepository);

        Inventario updated = service.actualizarUmbralMinimo(PRODUCT_ID, 4);

        assertEquals(6, updated.getStockActual());
        assertEquals(4, updated.getUmbralStockMinimo());
        verifyNoInteractions(movementRepository);
    }

    @Test
    void rejectsNullOrNegativeThresholdBeforeLoadingInventory() {
        var inventoryRepository = mock(InventarioRepository.class);
        var service = new InventarioService(inventoryRepository,
                mock(MovimientoInventarioRepository.class), mock(ProductoInventarioRepository.class));

        org.junit.jupiter.api.Assertions.assertThrows(
                InventarioService.UmbralStockInvalidoException.class,
                () -> service.actualizarUmbralMinimo(PRODUCT_ID, null));
        org.junit.jupiter.api.Assertions.assertThrows(
                InventarioService.UmbralStockInvalidoException.class,
                () -> service.actualizarUmbralMinimo(PRODUCT_ID, -1));
        verifyNoInteractions(inventoryRepository);
    }

    @Test
    void orderDeductionLocksInAscendingOrderAndCollectsEveryShortage() {
        var inventoryRepository = mock(InventarioRepository.class);
        var movementRepository = mock(MovimientoInventarioRepository.class);
        var productRepository = mock(ProductoInventarioRepository.class);
        Inventario higherId = new Inventario(20L, 1, 0);
        Inventario lowerId = new Inventario(10L, 2, 0);
        when(inventoryRepository.findByIdProductoForUpdate(10L)).thenReturn(Optional.of(lowerId));
        when(inventoryRepository.findByIdProductoForUpdate(20L)).thenReturn(Optional.of(higherId));
        var service = new InventarioService(inventoryRepository, movementRepository, productRepository);

        StockInsuficienteException exception = org.junit.jupiter.api.Assertions.assertThrows(
                StockInsuficienteException.class,
                () -> service.descontarParaPedido(90L, USER_ID, Map.of(20L, 3, 10L, 4)));

        assertEquals(2, exception.getFaltantes().size());
        assertEquals(10L, exception.getFaltantes().get(0).idProducto());
        assertEquals(2, exception.getFaltantes().get(0).disponible());
        assertEquals(4, exception.getFaltantes().get(0).solicitado());
        assertEquals(20L, exception.getFaltantes().get(1).idProducto());
        var ordered = inOrder(inventoryRepository);
        ordered.verify(inventoryRepository).findByIdProductoForUpdate(10L);
        ordered.verify(inventoryRepository).findByIdProductoForUpdate(20L);
        verifyNoInteractions(movementRepository);
    }
}
