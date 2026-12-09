package com.aromaderosas.aroma_rosas_api.Controller;

import java.time.LocalDate;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.aromaderosas.aroma_rosas_api.DTO.PaginaResponse;
import com.aromaderosas.aroma_rosas_api.DTO.CreatePendingPaymentRequest;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentRecordResponse;
import com.aromaderosas.aroma_rosas_api.DTO.PaymentSummaryResponse;
import com.aromaderosas.aroma_rosas_api.Servicio.PagosService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/pagos")
@Validated
public class PagosController {
    private final PagosService service;
    private final SessionAuthorization authorization;
    public PagosController(PagosService service, SessionAuthorization authorization) {
        this.service = service; this.authorization = authorization;
    }

    @GetMapping("/resumen")
    public PaymentSummaryResponse summary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.summary(desde, hasta);
    }

    @GetMapping
    public PaginaResponse<PaymentRecordResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Long pedidoId,
            @RequestParam(required = false) Long pagoId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.findPage(page, size, pedidoId, pagoId, q, estado, desde, hasta);
    }

    @PostMapping("/pendientes")
    public ResponseEntity<PaymentRecordResponse> createPending(
            @Valid @RequestBody CreatePendingPaymentRequest request,
            HttpServletRequest httpRequest) {
        authorization.requireRole(httpRequest, "ADMINISTRADOR");
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createPending(request));
    }

    @GetMapping("/{idPago}")
    public PaymentRecordResponse detail(@PathVariable long idPago, HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.findById(idPago);
    }
}
