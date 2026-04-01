package com.FarmChainX.backend;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class DatabaseSchemaFixer implements ApplicationRunner {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        System.out.println("🚀 FCX SYSTEM: STARTING DEFINITIVE DATABASE SCHEMA REPAIR...");

        // 🛠️ REPAIR 'orders' TABLE PK
        standardizePrimaryKey("orders", "id");

        // REPAIR 'orders' COLUMNS
        ensureColumn("orders", "tracking_number", "VARCHAR(255) UNIQUE");
        ensureColumn("orders", "listing_id", "BIGINT");
        ensureColumn("orders", "batch_id", "VARCHAR(255)");
        ensureColumn("orders", "consumer_id", "VARCHAR(255)");
        ensureColumn("orders", "distributor_id", "VARCHAR(255)");
        ensureColumn("orders", "quantity", "DOUBLE");
        ensureColumn("orders", "price_per_kg", "DOUBLE");
        ensureColumn("orders", "total_amount", "DOUBLE");
        ensureColumn("orders", "farmer_profit", "DOUBLE DEFAULT 0.0");
        ensureColumn("orders", "distributor_profit", "DOUBLE DEFAULT 0.0");
        ensureColumn("orders", "expected_delivery", "DATETIME");
        ensureColumn("orders", "status", "VARCHAR(100)");
        ensureColumn("orders", "created_at", "DATETIME");
        ensureColumn("orders", "updated_at", "DATETIME");
        ensureColumn("orders", "delivery_address", "TEXT");
        ensureColumn("orders", "contact_number", "VARCHAR(50)");
        ensureColumn("orders", "cancel_reason", "VARCHAR(255)");
        ensureColumn("orders", "cancelled_at", "DATETIME");
        ensureColumn("orders", "payment_method", "VARCHAR(50)");
        ensureColumn("orders", "payment_status", "VARCHAR(50)");
        ensureColumn("orders", "distributor_status", "VARCHAR(50)");
        ensureColumn("orders", "farmer_payment_status", "VARCHAR(50)");
        ensureColumn("orders", "warehouse_at", "DATETIME");
        ensureColumn("orders", "in_transit_at", "DATETIME");
        ensureColumn("orders", "delivered_at", "DATETIME");
        ensureColumn("orders", "warehouse_location", "VARCHAR(255)");
        ensureColumn("orders", "transit_location", "VARCHAR(255)");

        // 🛠️ REPAIR 'notifications' TABLE PK
        standardizePrimaryKey("notifications", "id");

        // REPAIR 'notifications' COLUMNS
        ensureColumn("notifications", "user_id", "VARCHAR(255)");
        ensureColumn("notifications", "user_role", "VARCHAR(50)");
        ensureColumn("notifications", "title", "VARCHAR(255)");
        ensureColumn("notifications", "message", "TEXT");
        ensureColumn("notifications", "notification_type", "VARCHAR(100)");
        ensureColumn("notifications", "related_ticket_id", "VARCHAR(255)");
        ensureColumn("notifications", "entity_id", "VARCHAR(255)");
        ensureColumn("notifications", "is_read", "BOOLEAN DEFAULT FALSE");
        ensureColumn("notifications", "created_at", "DATETIME");

        // 🛠️ REPAIR 'listings' TABLE PK (Keep as listing_id since models use it)
        standardizePrimaryKey("listings", "listing_id");

        System.out.println("✅ FCX SYSTEM: DEFINITIVE REPAIR COMPLETED.");
    }

    private void standardizePrimaryKey(String tableName, String targetPk) {
        try {
            List<String> allCols = jdbcTemplate.queryForList(
                    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
                    String.class, tableName);

            // 1. Check if targetPk already exists
            boolean hasTarget = allCols.stream().anyMatch(c -> c.equalsIgnoreCase(targetPk));

            // 2. Find any other "ID-like" columns that might be the PK
            String currentPk = null;
            List<Map<String, Object>> pkInfo = jdbcTemplate
                    .queryForList("SHOW KEYS FROM " + tableName + " WHERE Key_name = 'PRIMARY'");
            if (!pkInfo.isEmpty()) {
                currentPk = (String) pkInfo.get(0).get("Column_name");
            }

            if (currentPk == null) {
                // No PK! Look for anything with "id"
                for (String col : allCols) {
                    if (col.toLowerCase().contains("id")) {
                        currentPk = col;
                        break;
                    }
                }
            }

            if (currentPk != null && !currentPk.equalsIgnoreCase(targetPk)) {
                System.out.println("   ! AGGRESSIVE RENAMING: " + tableName + "." + currentPk + " -> " + targetPk);
                try {
                    // Drop target if it exists but isn't the PK to prevent conflict
                    if (hasTarget) {
                        jdbcTemplate.execute("ALTER TABLE " + tableName + " DROP COLUMN " + targetPk);
                    }
                    jdbcTemplate.execute("ALTER TABLE " + tableName + " CHANGE COLUMN " + currentPk + " " + targetPk
                            + " BIGINT AUTO_INCREMENT");
                } catch (Exception e) {
                    System.err.println("   ! Renaming attempt failed, trying raw add: " + e.getMessage());
                }
            } else if (currentPk == null) {
                System.out.println("   + CREATING PK: " + tableName + "." + targetPk);
                jdbcTemplate.execute("ALTER TABLE " + tableName + " ADD COLUMN " + targetPk
                        + " BIGINT PRIMARY KEY AUTO_INCREMENT FIRST");
            }
        } catch (Exception e) {
            System.err.println("   ❌ PK Standardizer Error on " + tableName + ": " + e.getMessage());
        }
    }

    private void ensureColumn(String tableName, String columnName, String definition) {
        try {
            List<String> columns = jdbcTemplate.queryForList(
                    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
                    String.class, tableName);

            if (!columns.contains(columnName)) {
                System.out.println("   + ADDING: " + tableName + "." + columnName);
                jdbcTemplate.execute("ALTER TABLE " + tableName + " ADD COLUMN " + columnName + " " + definition);
            } else {
                if (!definition.contains("PRIMARY KEY") && !definition.contains("AUTO_INCREMENT")) {
                    jdbcTemplate
                            .execute("ALTER TABLE " + tableName + " MODIFY COLUMN " + columnName + " " + definition);
                }
            }
        } catch (Exception e) {
            System.err.println("   ❌ COLUMN ERROR on " + tableName + "." + columnName + ": " + e.getMessage());
        }
    }
}
