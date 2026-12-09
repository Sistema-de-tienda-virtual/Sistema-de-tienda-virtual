package com.aromaderosas.aroma_rosas_api.Controller;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.aromaderosas.aroma_rosas_api.DTO.EntradaInventarioRequest;
import com.aromaderosas.aroma_rosas_api.DTO.InventarioResponse;
import com.aromaderosas.aroma_rosas_api.DTO.MermaInventarioRequest;
import com.aromaderosas.aroma_rosas_api.DTO.MovimientoInventarioResponse;
import com.aromaderosas.aroma_rosas_api.DTO.PaginaResponse;
import com.aromaderosas.aroma_rosas_api.DTO.ProductoInventarioResponse;
import com.aromaderosas.aroma_rosas_api.DTO.UmbralInventarioRequest;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario;
import com.aromaderosas.aroma_rosas_api.Moldes.MovimientoInventario.TipoMovimiento;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/inventario")
@Validated
public class InventarioController {

    public static final String PERMISO_LECTURA = "inventario:lectura";
    public static final String PERMISO_ENTRADA = "inventario:entrada";
    public static final String PERMISO_MERMA = "inventario:merma";
    public static final String PERMISO_UMBRAL = "inventario:umbral";

    private final InventarioService inventarioService;
    private final ObjectProvider<AuthenticatedActorProvider> actorProvider;

    public InventarioController(
            InventarioService inventarioService,
            ObjectProvider<AuthenticatedActorProvider> actorProvider) {
        this.inventarioService = inventarioService;
        this.actorProvider = actorProvider;
    }

    @GetMapping
    public PaginaResponse<ProductoInventarioResponse> listarInventario(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(required = false) @Size(max = 150) String q,
            @RequestParam(defaultValue = "ALL") @Pattern(regexp = "ALL|AVAILABLE|LOW|EMPTY") String stock) {
        obtenerActorConPermiso(PERMISO_LECTURA);
        Page<ProductoInventarioResponse> resultado = inventarioService.listarCatalogoInventario(
                PageRequest.of(page, size), q, stock);
        List<ProductoInventarioResponse> items = resultado.getContent();
        return new PaginaResponse<>(items, resultado.getNumber(), resultado.getSize(),
                resultado.getTotalElements(), resultado.getTotalPages());
    }

    @GetMapping("/{idProducto}")
    public ProductoInventarioResponse consultarInventario(
            @PathVariable @Positive Long idProducto) {
        obtenerActorConPermiso(PERMISO_LECTURA);
        return inventarioService.consultarProductoInventario(idProducto);
    }

    @PutMapping("/{idProducto}/umbral")
    public InventarioResponse actualizarUmbralMinimo(
            @PathVariable @Positive Long idProducto,
            @Valid @RequestBody UmbralInventarioRequest request) {
        obtenerActorConPermiso(PERMISO_UMBRAL);
        var inventario = inventarioService.actualizarUmbralMinimo(idProducto, request.umbralStockMinimo());
        return new InventarioResponse(inventario.getIdProducto(), inventario.getStockActual(),
                inventario.getUmbralStockMinimo());
    }

    @GetMapping("/{idProducto}/movimientos")
    public PaginaResponse<MovimientoInventarioResponse> consultarMovimientos(
            @PathVariable @Positive Long idProducto,
            @RequestParam(required = false) TipoMovimiento tipo,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        obtenerActorConPermiso(PERMISO_LECTURA);
        Page<MovimientoInventario> resultado = inventarioService.consultarMovimientos(
                idProducto, tipo, PageRequest.of(page, size));
        List<MovimientoInventarioResponse> items = resultado.getContent().stream()
                .map(InventarioController::toResponse)
                .toList();
        return new PaginaResponse<>(
                items,
                resultado.getNumber(),
                resultado.getSize(),
                resultado.getTotalElements(),
                resultado.getTotalPages());
    }

    @PostMapping("/{idProducto}/entradas")
    public ResponseEntity<MovimientoInventarioResponse> registrarEntrada(
            @PathVariable @Positive Long idProducto,
            @Valid @RequestBody EntradaInventarioRequest request) {
        AuthenticatedActor actor = obtenerActorConPermiso(PERMISO_ENTRADA);
        InventarioService.MovimientoInventarioRegistrado registrado = inventarioService.registrarEntradaConSaldo(
                idProducto, actor.idUsuario(), request.cantidad(), request.motivo());
        return ResponseEntity.status(201).body(toResponse(
                registrado.movimiento(), registrado.stockAnterior(), registrado.stockActual()));
    }

    @PostMapping("/{idProducto}/mermas")
    public ResponseEntity<MovimientoInventarioResponse> registrarMerma(
            @PathVariable @Positive Long idProducto,
            @Valid @RequestBody MermaInventarioRequest request) {
        AuthenticatedActor actor = obtenerActorConPermiso(PERMISO_MERMA);
        InventarioService.MovimientoInventarioRegistrado registrado = inventarioService.registrarMermaConSaldo(
                idProducto, actor.idUsuario(), request.cantidad(), request.motivo());
        return ResponseEntity.status(201).body(toResponse(
                registrado.movimiento(), registrado.stockAnterior(), registrado.stockActual()));
    }

    private AuthenticatedActor obtenerActorConPermiso(String permiso) {
        AuthenticatedActorProvider provider = actorProvider.getIfAvailable();
        if (provider == null) {
            throw new ActorProviderUnavailableException();
        }

        Optional<AuthenticatedActor> actorActual = provider.actorActual();
        if (actorActual == null || actorActual.isEmpty()) {
            throw new ActorUnauthenticatedException();
        }

        AuthenticatedActor actor = actorActual.get();
        if (actor.idUsuario() == null || actor.idUsuario() <= 0 || actor.permisos() == null) {
            throw new ActorProviderUnavailableException();
        }
        if (!actor.permisos().contains(permiso)) {
            throw new ActorForbiddenException();
        }
        return actor;
    }

    private static MovimientoInventarioResponse toResponse(MovimientoInventario movimiento) {
        return toResponse(movimiento, null, null);
    }

    private static MovimientoInventarioResponse toResponse(
            MovimientoInventario movimiento,
            Integer stockAnterior,
            Integer stockActual) {
        return new MovimientoInventarioResponse(
                movimiento.getIdMovimiento(),
                movimiento.getIdProducto(),
                movimiento.getIdUsuario(),
                movimiento.getIdPedido(),
                movimiento.getTipo(),
                movimiento.getCantidad(),
                movimiento.getFecha(),
                movimiento.getMotivo(),
                stockAnterior,
                stockActual);
    }

    /** Resolves inventory identity and permissions from the configured authentication mechanism. */
    public interface AuthenticatedActorProvider {
        Optional<AuthenticatedActor> actorActual();
    }

    /** Identity and permissions resolved by the trusted authentication provider, never by request data. */
    public record AuthenticatedActor(Long idUsuario, Set<String> permisos) {
    }

    public static final class ActorProviderUnavailableException extends RuntimeException {
        public ActorProviderUnavailableException() {
            super("El proveedor de identidad no está configurado.");
        }
    }

    public static final class ActorUnauthenticatedException extends RuntimeException {
        public ActorUnauthenticatedException() {
            super("Se requiere un actor autenticado.");
        }
    }

    public static final class ActorForbiddenException extends RuntimeException {
        public ActorForbiddenException() {
            super("El actor no tiene el permiso requerido.");
        }
    }
}
