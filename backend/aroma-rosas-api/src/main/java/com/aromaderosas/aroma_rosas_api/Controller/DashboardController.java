package com.aromaderosas.aroma_rosas_api.Controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.aromaderosas.aroma_rosas_api.DTO.AdminDashboardResponse;
import com.aromaderosas.aroma_rosas_api.DTO.EmployeeDashboardResponse;
import com.aromaderosas.aroma_rosas_api.Servicio.DashboardService;
import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final DashboardService service;
    private final SessionAuthorization authorization;
    public DashboardController(DashboardService service, SessionAuthorization authorization) {
        this.service = service; this.authorization = authorization;
    }

    @GetMapping("/admin")
    public AdminDashboardResponse admin(HttpServletRequest request) {
        authorization.requireRole(request, "ADMINISTRADOR");
        return service.admin();
    }

    @GetMapping("/employee")
    public EmployeeDashboardResponse employee(HttpServletRequest request) {
        AuthenticatedUser actor = authorization.requireAnyRole(request, "EMPLEADO", "REPARTIDOR", "ADMINISTRADOR");
        return service.employee(actor.idUsuario());
    }
}
