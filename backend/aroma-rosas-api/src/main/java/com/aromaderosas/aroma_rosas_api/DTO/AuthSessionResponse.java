package com.aromaderosas.aroma_rosas_api.DTO;

import java.util.Set;

public record AuthSessionResponse(
        boolean autenticado,
        Long idUsuario,
        String nombre,
        String correo,
        Set<String> roles) {
    public static AuthSessionResponse anonima() {
        return new AuthSessionResponse(false, null, null, null, Set.of());
    }
}
