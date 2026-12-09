package com.aromaderosas.aroma_rosas_api.Repositorio;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioAuthRepository {
    private static final String FIND_BY_EMAIL = """
            SELECT u.id_usuario, u.nombre, u.correo, u.contrasena_hash, u.estado,
                   u.intentos_fallidos, u.bloqueado_hasta,
                   r.nombre AS rol
            FROM usuario u
            LEFT JOIN usuario_rol ur ON ur.id_usuario = u.id_usuario
            LEFT JOIN rol r ON r.id_rol = ur.id_rol
            WHERE LOWER(u.correo) = LOWER(?)
            ORDER BY r.nombre
            """;

    private final JdbcTemplate jdbcTemplate;

    public UsuarioAuthRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<AuthAccount> findByEmail(String email) {
        List<AuthRow> rows = jdbcTemplate.query(FIND_BY_EMAIL, ROW_MAPPER, email);
        if (rows.isEmpty()) return Optional.empty();
        AuthRow first = rows.getFirst();
        Set<String> roles = new LinkedHashSet<>();
        rows.stream().map(AuthRow::role).filter(role -> role != null).forEach(roles::add);
        return Optional.of(new AuthAccount(first.id(), first.name(), first.email(),
                first.passwordHash(), first.status(), first.failedAttempts(), first.blockedUntil(), Set.copyOf(roles)));
    }

    public void registerFailedAttempt(Long userId) {
        jdbcTemplate.update("""
                UPDATE usuario
                SET bloqueado_hasta = IF(intentos_fallidos >= 4,
                        DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE), bloqueado_hasta),
                    intentos_fallidos = LEAST(intentos_fallidos + 1, 255)
                WHERE id_usuario = ? AND estado = 'ACTIVO'
                """, userId);
    }

    public void clearFailedAttempts(Long userId) {
        jdbcTemplate.update("UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id_usuario = ?",
                userId);
    }

    private static final RowMapper<AuthRow> ROW_MAPPER = UsuarioAuthRepository::mapRow;

    private static AuthRow mapRow(ResultSet rs, int rowNum) throws SQLException {
        return new AuthRow(rs.getLong("id_usuario"), rs.getString("nombre"),
                rs.getString("correo"), rs.getString("contrasena_hash"),
                rs.getString("estado"), rs.getInt("intentos_fallidos"),
                Optional.ofNullable(rs.getTimestamp("bloqueado_hasta")).map(Timestamp::toLocalDateTime).orElse(null),
                rs.getString("rol"));
    }

    private record AuthRow(Long id, String name, String email, String passwordHash,
            String status, Integer failedAttempts, LocalDateTime blockedUntil, String role) { }

    public record AuthAccount(Long id, String name, String email, String passwordHash,
            String status, Integer failedAttempts, LocalDateTime blockedUntil, Set<String> roles) { }
}
