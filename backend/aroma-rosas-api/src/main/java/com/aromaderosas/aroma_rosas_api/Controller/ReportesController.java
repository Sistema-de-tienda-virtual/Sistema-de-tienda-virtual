package com.aromaderosas.aroma_rosas_api.Controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.aromaderosas.aroma_rosas_api.DTO.OrderStatusResponse;
import com.aromaderosas.aroma_rosas_api.DTO.SalesSummaryResponse;
import com.aromaderosas.aroma_rosas_api.DTO.TopProductResponse;
import com.aromaderosas.aroma_rosas_api.Servicio.ReportesService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/api/reportes")
@Validated
public class ReportesController {
    private final ReportesService service;
    private final SessionAuthorization authorization;
    public ReportesController(ReportesService service, SessionAuthorization authorization) {
        this.service = service; this.authorization = authorization;
    }

    @GetMapping("/ventas")
    public SalesSummaryResponse sales(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.sales(desde, hasta);
    }

    @GetMapping("/productos-mas-vendidos")
    public List<TopProductResponse> topProducts(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limite,
            HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.topProducts(desde, hasta, limite);
    }

    @GetMapping("/pedidos-por-estado")
    public List<OrderStatusResponse> ordersByStatus(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.orderStatuses(desde, hasta);
    }
}
