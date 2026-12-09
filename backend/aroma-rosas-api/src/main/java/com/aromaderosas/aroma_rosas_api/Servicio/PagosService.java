package com.aromaderosas.aroma_rosas_api.Servicio;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.aromaderosas.aroma_rosas_api.DTO.PaginaResponse;
import com.aromaderosas.aroma_rosas_api.DTO.CreatePendingPaymentRequest;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentRecordResponse;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentSummaryResponse;
import com.aromaderosas.aroma_rosas_api.Repositorio.PagosRepository;

@Service
public class PagosService {
    private final PagosRepository repository;
    public PagosService(PagosRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public PaymentSummaryResponse summary(LocalDate from, LocalDate to) {
        validateDates(from, to);
        return repository.summary(from, to);
    }

    @Transactional
    public PaymentRecordResponse createPending(CreatePendingPaymentRequest request) {
        if (request == null || request.idPedido() == null || request.idPedido() < 1
                || request.metodo() == null
                || !List.of("TARJETA", "TRANSFERENCIA", "CONTRAENTREGA").contains(request.metodo())
                || request.claveIdempotencia() == null
                || !request.claveIdempotencia().matches("[A-Za-z0-9._:-]{1,100}")) {
            throw new InvalidPaymentQueryException("Los datos de pago pendiente no son válidos.");
        }
        return repository.createPending(request.idPedido(), request.metodo(), request.claveIdempotencia());
    }

    @Transactional(readOnly = true)
    public PaginaResponse<PaymentRecordResponse> findPage(int page, int size, Long orderId, Long paymentId,
            String query,
            String status, LocalDate from, LocalDate to) {
        if (page < 0 || size < 1 || size > 100) throw new InvalidPaymentQueryException("Paginación inválida.");
        if (orderId != null && orderId < 1) throw new InvalidPaymentQueryException("El identificador de pedido debe ser positivo.");
        if (paymentId != null && paymentId < 1) throw new InvalidPaymentQueryException("El identificador de pago debe ser positivo.");
        Long quickSearch = null;
        if (query != null && !query.isBlank()) {
            try { quickSearch = Long.valueOf(query.trim()); }
            catch (NumberFormatException exception) {
                throw new InvalidPaymentQueryException("Sin una referencia de transacción almacenada, busca por ID numérico de pago o pedido.");
            }
            if (quickSearch < 1) throw new InvalidPaymentQueryException("El identificador debe ser positivo.");
        }
        if (status != null && !List.of("PENDIENTE", "APROBADO", "RECHAZADO").contains(status)) {
            throw new InvalidPaymentQueryException("El estado debe ser PENDIENTE, APROBADO o RECHAZADO.");
        }
        if (from != null || to != null) validateDates(from, to);
        var slice = repository.findPage(page, size, orderId, paymentId, quickSearch, status, from, to);
        int totalPages = (int) Math.ceil((double) slice.total() / size);
        return new PaginaResponse<>(slice.items(), page, size, slice.total(), totalPages);
    }

    @Transactional(readOnly = true)
    public PaymentRecordResponse findById(long id) {
        if (id < 1) throw new InvalidPaymentQueryException("El identificador de pago debe ser positivo.");
        return repository.findById(id).orElseThrow(() -> new PaymentNotFoundException(id));
    }

    private static void validateDates(LocalDate from, LocalDate to) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new InvalidPaymentQueryException("Indica un periodo válido: desde debe ser anterior o igual a hasta.");
        }
        if (java.time.temporal.ChronoUnit.DAYS.between(from, to) > 732) {
            throw new InvalidPaymentQueryException("El periodo máximo permitido es de dos años.");
        }
    }

    public static class InvalidPaymentQueryException extends RuntimeException {
        public InvalidPaymentQueryException(String message) { super(message); }
    }
    public static class PaymentNotFoundException extends RuntimeException {
        public PaymentNotFoundException(long id) { super("No existe el pago " + id + "."); }
    }
}
