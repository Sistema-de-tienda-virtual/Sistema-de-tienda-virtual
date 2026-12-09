package com.aromaderosas.aroma_rosas_api.Controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;

import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;

class SessionAuthenticatedActorProviderTest {
    @Test
    void administratorCanReadAndManageInventoryThreshold() {
        var actor = actorFor("ADMINISTRADOR");
        assertEquals(Set.of(InventarioController.PERMISO_LECTURA,
                InventarioController.PERMISO_ENTRADA, InventarioController.PERMISO_MERMA,
                InventarioController.PERMISO_UMBRAL), actor.permisos());
    }

    @Test
    void employeeCanReadInventoryAndRegisterWasteButNotStockEntry() {
        var actor = actorFor("EMPLEADO");
        assertEquals(Set.of(InventarioController.PERMISO_LECTURA,
                InventarioController.PERMISO_MERMA), actor.permisos());
        assertTrue(!actor.permisos().contains(InventarioController.PERMISO_UMBRAL));
    }

    private static InventarioController.AuthenticatedActor actorFor(String role) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(AuthController.SESSION_USER, new AuthenticatedUser(
                73L, "Usuario de prueba", "prueba@example.test", Set.of(role)));
        request.setSession(session);

        StaticListableBeanFactory beans = new StaticListableBeanFactory();
        beans.addBean("servletRequest", request);
        var provider = new SessionAuthenticatedActorProvider(
                beans.getBeanProvider(jakarta.servlet.http.HttpServletRequest.class));
        var actor = provider.actorActual();
        assertTrue(actor.isPresent());
        return actor.orElseThrow();
    }
}
