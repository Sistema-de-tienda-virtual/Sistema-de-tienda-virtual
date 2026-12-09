package com.aromaderosas.aroma_rosas_api.Controller;

import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.aromaderosas.aroma_rosas_api.DTO.ApiErrorResponse;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.CantidadInvalidaException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.FiltroInventarioInvalidoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.IdentificadorInvalidoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.InventarioException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.InventarioInconsistenteException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.InventarioNoEncontradoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.MotivoInvalidoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.MotivoEntradaInvalidoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.UmbralStockInvalidoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.SolicitudPedidoInvalidaException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.StockFueraDeRangoException;
import com.aromaderosas.aroma_rosas_api.Servicio.InventarioService.StockInsuficienteException;

@RestControllerAdvice(assignableTypes = InventarioController.class)
public class InventarioExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleBodyValidation(MethodArgumentNotValidException exception) {
        Map<String, String> errors = new LinkedHashMap<>();
        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            errors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
        }
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "La solicitud contiene campos inválidos.", errors);
    }

    @ExceptionHandler({
            HandlerMethodValidationException.class,
            jakarta.validation.ConstraintViolationException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class,
            HttpMessageNotReadableException.class
    })
    public ResponseEntity<ApiErrorResponse> handleRequestValidation(Exception exception) {
        return response(HttpStatus.BAD_REQUEST, "INVALID_REQUEST",
                "La ruta, los parámetros o el formato de la solicitud no son válidos.");
    }

    @ExceptionHandler({
            IdentificadorInvalidoException.class,
            CantidadInvalidaException.class,
            MotivoInvalidoException.class,
            MotivoEntradaInvalidoException.class,
            UmbralStockInvalidoException.class,
            FiltroInventarioInvalidoException.class,
            SolicitudPedidoInvalidaException.class
    })
    public ResponseEntity<ApiErrorResponse> handleBusinessValidation(InventarioException exception) {
        return response(HttpStatus.BAD_REQUEST, "BUSINESS_VALIDATION_ERROR", exception.getMessage());
    }

    @ExceptionHandler(InventarioNoEncontradoException.class)
    public ResponseEntity<ApiErrorResponse> handleInventoryNotFound(InventarioException exception) {
        return response(HttpStatus.NOT_FOUND, "INVENTORY_NOT_FOUND", exception.getMessage());
    }

    @ExceptionHandler(StockInsuficienteException.class)
    public ResponseEntity<ApiErrorResponse> handleInsufficientStock(InventarioException exception) {
        StockInsuficienteException stockException = (StockInsuficienteException) exception;
        Map<String, String> faltantes = new LinkedHashMap<>();
        stockException.getFaltantes().forEach(f -> faltantes.put(
                "producto:" + f.idProducto(),
                "Disponible: " + f.disponible() + ", solicitado: " + f.solicitado() + "."));
        return response(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK", exception.getMessage(), faltantes);
    }

    @ExceptionHandler(StockFueraDeRangoException.class)
    public ResponseEntity<ApiErrorResponse> handleStockRange(InventarioException exception) {
        return response(HttpStatus.CONFLICT, "STOCK_RANGE_CONFLICT", exception.getMessage());
    }

    @ExceptionHandler(InventarioController.ActorProviderUnavailableException.class)
    public ResponseEntity<ApiErrorResponse> handleActorProviderUnavailable(RuntimeException exception) {
        return response(HttpStatus.SERVICE_UNAVAILABLE, "ACTOR_PROVIDER_UNAVAILABLE",
                "Las escrituras de inventario están deshabilitadas hasta configurar identidad real.");
    }

    @ExceptionHandler(InventarioController.ActorUnauthenticatedException.class)
    public ResponseEntity<ApiErrorResponse> handleUnauthenticated(RuntimeException exception) {
        return response(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", exception.getMessage());
    }

    @ExceptionHandler(InventarioController.ActorForbiddenException.class)
    public ResponseEntity<ApiErrorResponse> handleForbidden(RuntimeException exception) {
        return response(HttpStatus.FORBIDDEN, "FORBIDDEN", exception.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleIntegrityViolation(
            DataIntegrityViolationException exception) {
        String constraint = constraintName(exception);
        if (isKnownReferenceConstraint(constraint)) {
            return response(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_REFERENCE",
                    "Una referencia de inventario no corresponde a un registro válido.");
        }
        if (isKnownCheckConstraint(constraint)) {
            return response(HttpStatus.UNPROCESSABLE_ENTITY, "DATABASE_RULE_VIOLATION",
                    "La operación no cumple una regla de integridad del inventario.");
        }
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INTEGRITY_ERROR",
                "No fue posible guardar la operación por una inconsistencia de datos.");
    }

    @ExceptionHandler(InventarioInconsistenteException.class)
    public ResponseEntity<ApiErrorResponse> handleInconsistentInventory(InventarioException exception) {
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INVENTORY_INCONSISTENT",
                "El inventario contiene datos inconsistentes.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(Exception exception) {
        return response(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "Ocurrió un error inesperado al procesar la solicitud.");
    }

    private static boolean isKnownReferenceConstraint(String name) {
        return name != null && switch (name.toLowerCase()) {
            case "fk_inventario_producto", "fk_movimiento_producto",
                    "fk_movimiento_usuario", "fk_movimiento_pedido" -> true;
            default -> false;
        };
    }

    private static boolean isKnownCheckConstraint(String name) {
        return name != null && switch (name.toLowerCase()) {
            case "ck_inventario_stock", "ck_inventario_umbral", "ck_movimiento_cantidad",
                    "ck_movimiento_motivo_merma", "ck_movimiento_pedido_venta" -> true;
            default -> false;
        };
    }

    private static String constraintName(Throwable exception) {
        for (Throwable current = exception; current != null; current = current.getCause()) {
            if (current instanceof ConstraintViolationException hibernateException
                    && hibernateException.getConstraintName() != null) {
                return hibernateException.getConstraintName();
            }
            if (current instanceof SQLException sqlException && sqlException.getMessage() != null) {
                String message = sqlException.getMessage();
                for (String candidate : new String[]{
                        "fk_inventario_producto", "fk_movimiento_producto",
                        "fk_movimiento_usuario", "fk_movimiento_pedido",
                        "ck_inventario_stock", "ck_inventario_umbral",
                        "ck_movimiento_cantidad", "ck_movimiento_motivo_merma",
                        "ck_movimiento_pedido_venta"}) {
                    if (message.toLowerCase().contains(candidate)) {
                        return candidate;
                    }
                }
            }
        }
        return null;
    }

    private static ResponseEntity<ApiErrorResponse> response(
            HttpStatus status,
            String code,
            String message) {
        return response(status, code, message, Map.of());
    }

    private static ResponseEntity<ApiErrorResponse> response(
            HttpStatus status,
            String code,
            String message,
            Map<String, String> fieldErrors) {
        return ResponseEntity.status(status)
                .body(new ApiErrorResponse(code, message, fieldErrors));
    }
}
