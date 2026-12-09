package com.aromaderosas.aroma_rosas_api.Controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.aromaderosas.aroma_rosas_api.DTO.ApiErrorResponse;
import com.aromaderosas.aroma_rosas_api.Servicio.PagosService.InvalidPaymentQueryException;
import com.aromaderosas.aroma_rosas_api.Servicio.PagosService.PaymentNotFoundException;
import com.aromaderosas.aroma_rosas_api.Repositorio.PagosRepository.IdempotencyConflictException;
import com.aromaderosas.aroma_rosas_api.Repositorio.PagosRepository.InvalidPaymentDataException;
import com.aromaderosas.aroma_rosas_api.Repositorio.PagosRepository.PaymentOrderNotFoundException;
import com.aromaderosas.aroma_rosas_api.Servicio.ReportesService.InvalidReportRequestException;

@RestControllerAdvice(assignableTypes = {ReportesController.class, PagosController.class})
public class ReportingExceptionAdvice {
    @ExceptionHandler({InvalidPaymentQueryException.class, InvalidReportRequestException.class})
    ResponseEntity<ApiErrorResponse> invalidRequest(RuntimeException exception) {
        return ResponseEntity.badRequest().body(new ApiErrorResponse("INVALID_REQUEST", exception.getMessage(), Map.of()));
    }
    @ExceptionHandler(PaymentNotFoundException.class)
    ResponseEntity<ApiErrorResponse> paymentNotFound(PaymentNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiErrorResponse("PAYMENT_NOT_FOUND", exception.getMessage(), Map.of()));
    }
    @ExceptionHandler(PaymentOrderNotFoundException.class)
    ResponseEntity<ApiErrorResponse> orderNotFound(PaymentOrderNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiErrorResponse("ORDER_NOT_FOUND", exception.getMessage(), Map.of()));
    }
    @ExceptionHandler(InvalidPaymentDataException.class)
    ResponseEntity<ApiErrorResponse> invalidPaymentData(InvalidPaymentDataException exception) {
        return ResponseEntity.badRequest()
                .body(new ApiErrorResponse("INVALID_PAYMENT", exception.getMessage(), Map.of()));
    }
    @ExceptionHandler(IdempotencyConflictException.class)
    ResponseEntity<ApiErrorResponse> idempotencyConflict(IdempotencyConflictException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiErrorResponse("IDEMPOTENCY_CONFLICT", exception.getMessage(), Map.of()));
    }
}
