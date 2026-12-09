package com.aromaderosas.aroma_rosas_api.Servicio;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.aromaderosas.aroma_rosas_api.DTO.OrderStatusResponse;
import com.aromaderosas.aroma_rosas_api.DTO.SalesSummaryResponse;
import com.aromaderosas.aroma_rosas_api.DTO.SalesSummaryResponse.WeeklySales;
import com.aromaderosas.aroma_rosas_api.DTO.TopProductResponse;
import com.aromaderosas.aroma_rosas_api.Repositorio.ReportesRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.ReportesRepository.SalesTotal;

@Service
public class ReportesService {
    private final ReportesRepository repository;
    public ReportesService(ReportesRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public SalesSummaryResponse sales(LocalDate from, LocalDate to) {
        validatePeriod(from, to);
        SalesTotal total = repository.salesTotal(from, to);
        List<WeeklySales> weekly = repository.weeklySales(from, to);
        return new SalesSummaryResponse(total.amount(), total.orders(), from, to, weekly);
    }

    @Transactional(readOnly = true)
    public List<TopProductResponse> topProducts(LocalDate from, LocalDate to, int limit) {
        validatePeriod(from, to);
        if (limit < 1 || limit > 100) throw new InvalidReportRequestException("El límite debe estar entre 1 y 100.");
        return repository.topProducts(from, to, limit);
    }

    @Transactional(readOnly = true)
    public List<OrderStatusResponse> orderStatuses(LocalDate from, LocalDate to) {
        validatePeriod(from, to);
        return repository.orderStatuses(from, to);
    }

    private static void validatePeriod(LocalDate from, LocalDate to) {
        if (from == null || to == null || from.isAfter(to)) {
            throw new InvalidReportRequestException("El periodo es inválido: desde debe ser anterior o igual a hasta.");
        }
        if (java.time.temporal.ChronoUnit.DAYS.between(from, to) > 732) {
            throw new InvalidReportRequestException("El periodo máximo permitido es de dos años.");
        }
    }

    public static class InvalidReportRequestException extends RuntimeException {
        public InvalidReportRequestException(String message) { super(message); }
    }
}
