package com.aromaderosas.aroma_rosas_api;

import java.time.LocalDate;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;

/** Minimal fixtures that honor the required columns and foreign keys in the MySQL 8 schema. */
public final class TestDatabaseFixtures {
    private TestDatabaseFixtures() { }

    public static long category(JdbcTemplate jdbc) {
        return insert(jdbc, "INSERT INTO categoria (nombre) VALUES (?)", "test-" + UUID.randomUUID());
    }

    public static long product(JdbcTemplate jdbc, long categoryId) {
        return insert(jdbc, """
                INSERT INTO producto (id_categoria,nombre,descripcion,precio,fecha_ingreso)
                VALUES (?,?,?,?,?)
                """, categoryId, "Producto de prueba " + UUID.randomUUID(), "Fixture automatizado",
                new java.math.BigDecimal("1.00"), LocalDate.now());
    }

    public static long user(JdbcTemplate jdbc) {
        String unique = UUID.randomUUID().toString();
        return insert(jdbc, "INSERT INTO usuario (nombre,correo,contrasena_hash) VALUES (?,?,?)",
                "Usuario de prueba", "test-" + unique + "@example.invalid", "test-only-hash");
    }

    public static long deliverySlot(JdbcTemplate jdbc) {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        int offset = Math.floorMod(unique.hashCode(), 1200);
        java.time.LocalTime start = java.time.LocalTime.MIDNIGHT.plusMinutes(offset);
        return insert(jdbc, "INSERT INTO franja_horaria (hora_inicio,hora_fin,cupo_maximo) VALUES (?,?,?)",
                start, start.plusMinutes(1), 1);
    }

    public static long order(JdbcTemplate jdbc, long userId, long slotId) {
        return insert(jdbc, """
                INSERT INTO pedido (id_usuario,id_franja_horaria,nombre_comprador,nombre_destinatario,
                                    fecha_entrega,total)
                VALUES (?,?,?,?,?,?)
                """, userId, slotId, "Comprador de prueba", "Destinatario de prueba",
                LocalDate.now(), new java.math.BigDecimal("0.00"));
    }

    private static long insert(JdbcTemplate jdbc, String sql, Object... values) {
        Long id = jdbc.execute((Connection connection) -> {
            try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                for (int index = 0; index < values.length; index++) statement.setObject(index + 1, values[index]);
                statement.executeUpdate();
                try (var keys = statement.getGeneratedKeys()) {
                    if (!keys.next()) throw new IllegalStateException("MySQL no devolvió el ID del fixture.");
                    return keys.getLong(1);
                }
            }
        });
        if (id == null || id <= 0) throw new IllegalStateException("MySQL no devolvió el ID del fixture.");
        return id;
    }
}
