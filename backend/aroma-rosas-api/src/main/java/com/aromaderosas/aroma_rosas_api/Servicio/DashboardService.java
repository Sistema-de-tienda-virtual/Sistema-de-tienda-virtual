package com.aromaderosas.aroma_rosas_api.Servicio;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.aromaderosas.aroma_rosas_api.DTO.AdminDashboardResponse;
import com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse;
import com.aromaderosas.aroma_rosas_api.Repositorio.DashboardRepository;

@Service
public class DashboardService {
    private static final List<String> ORDER_STATES = List.of(
            "CONFIRMADO", "EN_PREPARACION", "EN_CAMINO", "ENTREGADO", "CANCELADO");
    private final DashboardRepository repository;
    public DashboardService(DashboardRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public AdminDashboardResponse admin() {
        var sales = repository.salesToday();
        Map<String, Long> counts = new LinkedHashMap<>();
        ORDER_STATES.forEach(state -> counts.put(state, 0L));
        counts.putAll(repository.orderCounts());
        long orderTotal = counts.values().stream().mapToLong(Long::longValue).sum();
        return new AdminDashboardResponse(sales.amount(), sales.orders(), orderTotal, Map.copyOf(counts),
                repository.lowStockCount(), repository.lowStockProducts(5), repository.recentOrders(),
                repository.recentActivity());
    }

    @Transactional(readOnly = true)
    public EmployeeDashboardResponse employee(long userId) {
        var result = repository.employeeDeliveries(userId);
        return new EmployeeDashboardResponse(repository.orderCount("CONFIRMADO"),
                repository.orderCount("EN_PREPARACION"), result.inTransit(), result.deliveredToday(),
                repository.lowStockCount(), repository.wasteCountTodayForUser(userId),
                repository.employeeLowStockProducts(5), repository.employeeRecentActivity(userId), result.orders());
    }
}
