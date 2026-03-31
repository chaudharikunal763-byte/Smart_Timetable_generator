package com.timetable;

import com.timetable.model.User;
import com.timetable.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class DataSeeder implements CommandLineRunner {

    @Autowired private UserRepository userRepo;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private Environment env;

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(DataSeeder.class);

    @Override
    public void run(String... args) {
        fixStaleColumns();
        migrateTimeSlotDayColumn();
        seedDefaultUsers();
    }

    private void fixStaleColumns() {
        if (!isMySql()) {
            return;
        }
        fixColumn("time_slots", "day_of_week");
        fixColumn("timetables", "name");
    }

    private boolean isMySql() {
        String url = env.getProperty("spring.datasource.url", "");
        return url.contains(":mysql:");
    }

    private void migrateTimeSlotDayColumn() {
        try {
            if (!columnExists("time_slots", "slot_day")) {
                return;
            }

            if (columnExists("time_slots", "day")) {
                jdbc.update("""
                    UPDATE time_slots
                    SET slot_day = COALESCE(slot_day, day)
                    WHERE slot_day IS NULL AND day IS NOT NULL
                    """);
            }

            if (columnExists("time_slots", "day_of_week")) {
                jdbc.update("""
                    UPDATE time_slots
                    SET slot_day = COALESCE(slot_day, day_of_week)
                    WHERE slot_day IS NULL AND day_of_week IS NOT NULL
                    """);
            }
        } catch (org.springframework.dao.DataAccessException e) {
            log.warn("Could not migrate time_slots.slot_day values: {}", e.getMessage());
        }
    }

    private boolean columnExists(String table, String column) {
        Integer count = jdbc.queryForObject(
            """
            SELECT COUNT(*)
            FROM information_schema.columns
            WHERE LOWER(table_name) = LOWER(?)
              AND LOWER(column_name) = LOWER(?)
            """,
            Integer.class,
            table,
            column
        );
        return count != null && count > 0;
    }

    private static final java.util.Set<String> ALLOWED_TABLES = java.util.Set.of("time_slots", "timetables");
    private static final java.util.Set<String> ALLOWED_COLUMNS = java.util.Set.of("day_of_week", "name");

    private void fixColumn(String table, String column) {
        if (!ALLOWED_TABLES.contains(table) || !ALLOWED_COLUMNS.contains(column)) {
            log.warn("fixColumn: rejected unknown table/column: {}.{}", table, column);
            return;
        }
        try {
            Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM information_schema.COLUMNS " +
                "WHERE TABLE_SCHEMA = DATABASE() " +
                "AND TABLE_NAME = ? AND COLUMN_NAME = ? AND IS_NULLABLE = 'NO'",
                Integer.class, table, column
            );
            if (count != null && count > 0) {
                jdbc.execute("ALTER TABLE `" + table + "` MODIFY COLUMN `" + column + "` VARCHAR(255) NULL DEFAULT NULL");
                log.info("\u2705 Fixed stale column {}.{}", table, column);
            }
        } catch (org.springframework.dao.DataAccessException e) {
            log.warn("Could not fix {}.{}: {}", table, column, e.getMessage(), e);
        }
    }

    private void seedDefaultUsers() {
        if (!userRepo.existsByUsername("admin")) {
            User admin = new User();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("Admin@2024!"));
            admin.setRole(User.Role.ADMIN);
            userRepo.save(admin);
            log.info("Created default ADMIN user");
        }
    }
}
