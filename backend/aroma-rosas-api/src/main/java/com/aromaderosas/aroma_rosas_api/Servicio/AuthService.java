package com.aromaderosas.aroma_rosas_api.Servicio;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;

import com.aromaderosas.aroma_rosas_api.Repositorio.UsuarioAuthRepository;
import com.aromaderosas.aroma_rosas_api.Repositorio.UsuarioAuthRepository.AuthAccount;

@Service
public class AuthService {
    private final UsuarioAuthRepository repository;
    private final BCryptPasswordEncoder passwordEncoder;

    public AuthService(UsuarioAuthRepository repository, BCryptPasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public AuthenticatedUser authenticate(String email, String password) {
        AuthAccount account = repository.findByEmail(email)
                .orElseThrow(InvalidCredentialsException::new);
        if (account.blockedUntil() != null && account.blockedUntil().isAfter(LocalDateTime.now())) {
            throw new InvalidCredentialsException();
        }
        if (!"ACTIVO".equals(account.status()) || account.roles().isEmpty()) {
            throw new InvalidCredentialsException();
        }
        boolean validHash = account.passwordHash() != null
                && account.passwordHash().matches("^\\$2[aby]\\$[0-9]{2}\\$.*$");
        if (!validHash) {
            // Legacy placeholders or unsupported encodings must not lock otherwise active accounts.
            throw new InvalidCredentialsException();
        }
        boolean passwordMatches;
        try {
            passwordMatches = passwordEncoder.matches(password, account.passwordHash());
        } catch (IllegalArgumentException ignored) {
            throw new InvalidCredentialsException();
        }
        if (!passwordMatches) {
            repository.registerFailedAttempt(account.id());
            throw new InvalidCredentialsException();
        }
        repository.clearFailedAttempts(account.id());
        return new AuthenticatedUser(account.id(), account.name(), account.email(), account.roles());
    }

    public record AuthenticatedUser(Long idUsuario, String nombre, String correo,
            java.util.Set<String> roles) implements java.io.Serializable { }

    public static class InvalidCredentialsException extends RuntimeException {
        public InvalidCredentialsException() {
            super("Correo o contraseña incorrectos, o cuenta no habilitada.");
        }
    }
}
