package com.aromaderosas.aroma_rosas_api.Controller;

import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.beans.factory.ObjectProvider;

import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;

import jakarta.servlet.http.HttpServletRequest;

@Component
public class SessionAuthenticatedActorProvider implements InventarioController.AuthenticatedActorProvider {
    private final ObjectProvider<HttpServletRequest> requestProvider;

    public SessionAuthenticatedActorProvider(ObjectProvider<HttpServletRequest> requestProvider) {
        this.requestProvider = requestProvider;
    }

    @Override
    public Optional<InventarioController.AuthenticatedActor> actorActual() {
        HttpServletRequest request = requestProvider.getIfAvailable();
        if (request == null) return Optional.empty();
        var session = request.getSession(false);
        if (session == null) return Optional.empty();
        Object value = session.getAttribute(AuthController.SESSION_USER);
        if (!(value instanceof AuthenticatedUser user)) return Optional.empty();
        Set<String> permissions = user.roles().stream().flatMap(SessionAuthenticatedActorProvider::permissionsFor)
                .collect(Collectors.toUnmodifiableSet());
        return Optional.of(new InventarioController.AuthenticatedActor(user.idUsuario(), permissions));
    }

    private static java.util.stream.Stream<String> permissionsFor(String role) {
        if ("ADMINISTRADOR".equals(role)) {
            return java.util.stream.Stream.of(InventarioController.PERMISO_LECTURA,
                    InventarioController.PERMISO_ENTRADA,
                    InventarioController.PERMISO_MERMA,
                    InventarioController.PERMISO_UMBRAL);
        }
        if ("EMPLEADO".equals(role)) {
            return java.util.stream.Stream.of(InventarioController.PERMISO_LECTURA,
                    InventarioController.PERMISO_MERMA);
        }
        return java.util.stream.Stream.empty();
    }
}
