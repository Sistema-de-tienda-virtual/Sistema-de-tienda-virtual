package com.aromaderosas.aroma_rosas_api.Controller;

import org.springframework.stereotype.Component;

import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;

import jakarta.servlet.http.HttpServletRequest;

@Component
public class SessionAuthorization {
    public AuthenticatedUser requireRole(HttpServletRequest request, String role) {
        return requireAnyRole(request, role);
    }

    public AuthenticatedUser requireAnyRole(HttpServletRequest request, String... roles) {
        var session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute(AuthController.SESSION_USER);
        if (!(value instanceof AuthenticatedUser user)) throw new UnauthenticatedException();
        if (java.util.Arrays.stream(roles).noneMatch(user.roles()::contains)) throw new ForbiddenException();
        return user;
    }

    public static class UnauthenticatedException extends RuntimeException { }
    public static class ForbiddenException extends RuntimeException { }
}
