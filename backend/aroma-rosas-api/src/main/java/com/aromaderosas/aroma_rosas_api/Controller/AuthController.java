package com.aromaderosas.aroma_rosas_api.Controller;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.aromaderosas.aroma_rosas_api.DTO.AuthSessionResponse;
import com.aromaderosas.aroma_rosas_api.DTO.ApiErrorResponse;
import com.aromaderosas.aroma_rosas_api.DTO.LoginRequest;
import com.aromaderosas.aroma_rosas_api.Servicio.AuthService;
import com.aromaderosas.aroma_rosas_api.Servicio.AuthService.AuthenticatedUser;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public static final String SESSION_USER = AuthController.class.getName() + ".user";
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/session")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request, HttpServletRequest servletRequest) {
        AuthenticatedUser user;
        try {
            user = authService.authenticate(request.correo().trim(), request.contrasena());
        } catch (AuthService.InvalidCredentialsException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                    new ApiErrorResponse("INVALID_CREDENTIALS", exception.getMessage(), java.util.Map.of()));
        }
        HttpSession session = servletRequest.getSession(false);
        if (session == null) session = servletRequest.getSession(true);
        else servletRequest.changeSessionId();
        session.setAttribute(SESSION_USER, user);
        return ResponseEntity.ok(toResponse(user));
    }

    @GetMapping("/session")
    public AuthSessionResponse currentSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) return AuthSessionResponse.anonima();
        Object value = session.getAttribute(SESSION_USER);
        return value instanceof AuthenticatedUser user ? toResponse(user) : AuthSessionResponse.anonima();
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        Optional.ofNullable(request.getSession(false)).ifPresent(HttpSession::invalidate);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    private static AuthSessionResponse toResponse(AuthenticatedUser user) {
        return new AuthSessionResponse(true, user.idUsuario(), user.nombre(), user.correo(), user.roles());
    }
}
