package com.FarmChainX.backend.Config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.Statement;
import com.FarmChainX.backend.Repository.UserRepository;
import com.FarmChainX.backend.Model.User;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.util.UUID;
import java.util.HashSet;
import java.util.Set;
import java.util.Map;
import java.util.LinkedHashMap;
import java.time.LocalDateTime;

@Component
@Order(1)
@org.springframework.context.annotation.Profile("!test")
public class DatabaseInitializer implements CommandLineRunner {

    private final DataSource dataSource;
    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public DatabaseInitializer(DataSource dataSource, UserRepository userRepository) {
        this.dataSource = dataSource;
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) throws Exception {

        try (Connection connection = dataSource.getConnection()) {
            System.out.println("\n====================================================");
            System.out.println("🔧 Database Initialization Started");
            System.out.println("====================================================");

            DatabaseMetaData metaData = connection.getMetaData();

            ResultSet tables = metaData.getTables(null, null, "crops", new String[] { "TABLE" });

            if (tables.next()) {
                System.out.println("➡ Existing crops table detected. Checking structure...");

                ResultSet columns = metaData.getColumns(null, null, "crops", null);
                Set<String> existingColumns = new HashSet<>();

                while (columns.next()) {
                    existingColumns.add(columns.getString("COLUMN_NAME"));
                }

                try (Statement stmt = connection.createStatement()) {

                    String[][] requiredColumns = {
                            { "crop_name", "VARCHAR(255)" },
                            { "crop_type", "VARCHAR(255)" },
                            { "price", "DOUBLE" },
                            { "quantity", "VARCHAR(255)" },
                            { "quality_grade", "VARCHAR(50)" },
                            { "location", "VARCHAR(255)" },
                            { "actual_harvest_date", "VARCHAR(255)" },
                            { "qr_code_url", "TEXT" },
                            { "description", "TEXT" },
                            { "variety", "VARCHAR(255)" },
                            { "stage", "VARCHAR(255)" },
                            { "status", "VARCHAR(255)" },
                            { "is_blocked", "BOOLEAN DEFAULT FALSE" },
                            { "actual_yield", "VARCHAR(255)" },
                            { "estimated_yield", "VARCHAR(255)" },
                            { "expected_harvest_date", "VARCHAR(255)" },
                            { "sow_date", "VARCHAR(255)" },
                            { "ai_confidence_score", "DOUBLE" },
                            { "trace_log", "TEXT" },
                            { "crop_image_url", "VARCHAR(1024)" },
                            { "quality_check_status", "VARCHAR(50) DEFAULT 'PENDING'" }
                    };

                    for (String[] col : requiredColumns) {
                        String colName = col[0];
                        String type = col[1];

                        if (!existingColumns.contains(colName)) {
                            System.out.println("⚠️ Adding missing column to crops: " + colName);
                            stmt.execute("ALTER TABLE crops ADD COLUMN " + colName + " " + type);
                        }
                    }
                }

                System.out.println(" Crops table schema updated!");

            } else {
                System.out.println(" Crops table not found — creating new table...");

                try (Statement stmt = connection.createStatement()) {
                    createCropsTable(stmt);
                }

                System.out.println(" New crops table created!");
            }

            // Check if listings table exists
            ResultSet listingsTables = metaData.getTables(null, null, "listings", new String[] { "TABLE" });
            if (!listingsTables.next()) {
                System.out.println(" Listings table not found — creating new table...");
                try (Statement stmt = connection.createStatement()) {
                    createListingsTable(stmt);
                }
                System.out.println("New listings table created!");
            } else {
                System.out.println(" Listings table already exists.");
            }

            // Check if batch_records table exists
            ResultSet batchTables = metaData.getTables(null, null, "batch_records", new String[] { "TABLE" });
            if (!batchTables.next()) {
                System.out.println(" Batch records table not found — creating new table...");
                try (Statement stmt = connection.createStatement()) {
                    createBatchRecordsTable(stmt);
                }
                System.out.println(" New batch_records table created!");
            } else {
                System.out.println(" Batch records table already exists. Checking structure...");
                ResultSet columns = metaData.getColumns(null, null, "batch_records", null);
                Set<String> existingColumns = new HashSet<>();
                while (columns.next()) {
                    existingColumns.add(columns.getString("COLUMN_NAME"));
                }

                try (Statement stmt = connection.createStatement()) {
                    String[][] requiredColumns = {
                            { "status", "VARCHAR(50)" },
                            { "distributor_id", "VARCHAR(255)" },
                            { "is_blocked", "BOOLEAN DEFAULT FALSE" },
                            { "rejected_by", "VARCHAR(255)" },
                            { "reject_reason", "VARCHAR(500)" },
                            { "rejection_reason", "VARCHAR(500)" },
                            { "crop_id", "BIGINT" }
                    };

                    for (String[] col : requiredColumns) {
                        String colName = col[0];
                        String type = col[1];
                        if (!existingColumns.contains(colName)) {
                            System.out.println("⚠️ Adding missing column to batch_records: " + colName);
                            stmt.execute("ALTER TABLE batch_records ADD COLUMN " + colName + " " + type);
                        }
                    }

                    // Rename lifecycle_status to status if it exists and status is missing
                    if (existingColumns.contains("lifecycle_status") && !existingColumns.contains("status")) {
                        System.out.println("🔄 Renaming lifecycle_status to status in batch_records");
                        stmt.execute("ALTER TABLE batch_records CHANGE COLUMN lifecycle_status status VARCHAR(50)");
                    }
                }
            }

            // Check if notifications table exists
            ResultSet notificationTables = metaData.getTables(null, null, "notifications", new String[] { "TABLE" });
            if (!notificationTables.next()) {
                System.out.println(" Notifications table not found — creating new table...");
                try (Statement stmt = connection.createStatement()) {
                    createNotificationsTable(stmt);
                }
                System.out.println(" New notifications table created!");
            } else {
                System.out.println(" Notifications table already exists. Checking structure...");
                ResultSet columns = metaData.getColumns(null, null, "notifications", null);
                Set<String> existingColumns = new HashSet<>();
                while (columns.next()) {
                    existingColumns.add(columns.getString("COLUMN_NAME"));
                }

                try (Statement stmt = connection.createStatement()) {
                    String[][] requiredColumns = {
                            { "user_id", "VARCHAR(255)" },
                            { "user_role", "VARCHAR(50)" },
                            { "title", "VARCHAR(255)" },
                            { "message", "TEXT" },
                            { "notification_type", "VARCHAR(100)" },
                            { "entity_id", "VARCHAR(255)" },
                            { "is_read", "BOOLEAN DEFAULT FALSE" },
                            { "created_at", "TIMESTAMP DEFAULT CURRENT_TIMESTAMP" }
                    };

                    for (String[] col : requiredColumns) {
                        String colName = col[0];
                        String type = col[1];
                        if (!existingColumns.contains(colName)) {
                            System.out.println("⚠️ Adding missing column to notifications: " + colName);
                            stmt.execute("ALTER TABLE notifications ADD COLUMN " + colName + " " + type);
                        }
                    }
                }
            }

            // Check if batch_trace table exists
            ResultSet traceTables = metaData.getTables(null, null, "batch_trace", new String[] { "TABLE" });
            if (!traceTables.next()) {
                System.out.println(" Batch trace table not found — creating new table...");
                try (Statement stmt = connection.createStatement()) {
                    createBatchTraceTable(stmt);
                }
                System.out.println(" New batch_trace table created!");
            } else {
                System.out.println(" Batch trace table already exists. Checking structure...");
                ResultSet columns = metaData.getColumns(null, null, "batch_trace", null);
                Set<String> existingColumns = new HashSet<>();
                while (columns.next()) {
                    existingColumns.add(columns.getString("COLUMN_NAME"));
                }

                try (Statement stmt = connection.createStatement()) {
                    String[][] requiredColumns = {
                            { "batch_id", "VARCHAR(255)" },
                            { "farmer_id", "VARCHAR(255)" },
                            { "status", "VARCHAR(100)" },
                            { "changed_by", "VARCHAR(255)" },
                            { "timestamp", "TIMESTAMP DEFAULT CURRENT_TIMESTAMP" }
                    };

                    for (String[] col : requiredColumns) {
                        String colName = col[0];
                        String type = col[1];
                        if (!existingColumns.contains(colName)) {
                            System.out.println("⚠️ Adding missing column to batch_trace: " + colName);
                            stmt.execute("ALTER TABLE batch_trace ADD COLUMN " + colName + " " + type);
                        }
                    }
                }
            }

            System.out.println("====================================================");
            System.out.println(" Database Initialization Complete");
            System.out.println("====================================================");

            initializeDefaultAdmin();
            initializeLocations();

        } catch (Exception e) {
            System.err.println("\n DATABASE INITIALIZATION FAILED ");
            System.err.println("Error: " + e.getMessage());
            throw e;
        }
    }

    private void initializeLocations() {
        System.out.println("📍 Initializing Comprehensive Indian Locations...");
        try (Connection connection = dataSource.getConnection();
                Statement stmt = connection.createStatement()) {

            // Create tables if not handled by Hibernate
            stmt.execute(
                    "CREATE TABLE IF NOT EXISTS states (id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) UNIQUE NOT NULL)");
            stmt.execute(
                    "CREATE TABLE IF NOT EXISTS districts (id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, state_id BIGINT, FOREIGN KEY (state_id) REFERENCES states(id))");

            // Check if states exist
            ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM states");
            if (rs.next() && rs.getInt(1) == 0) {
                Map<String, String[]> locationData = new LinkedHashMap<>();
                locationData.put("Andaman and Nicobar Islands", new String[] { "Port Blair", "Nicobar" });
                locationData.put("Andhra Pradesh",
                        new String[] { "Visakhapatnam", "Vijayawada", "Guntur", "Nellore", "Kurnool" });
                locationData.put("Arunachal Pradesh", new String[] { "Itanagar", "Tawang", "Ziro" });
                locationData.put("Assam", new String[] { "Guwahati", "Dibrugarh", "Silchar", "Jorhat" });
                locationData.put("Bihar", new String[] { "Patna", "Gaya", "Bhagalpur", "Muzaffarpur" });
                locationData.put("Chandigarh", new String[] { "Chandigarh" });
                locationData.put("Chhattisgarh", new String[] { "Raipur", "Bhilai", "Bilaspur" });
                locationData.put("Dadra and Nagar Haveli and Daman and Diu",
                        new String[] { "Daman", "Diu", "Silvassa" });
                locationData.put("Delhi", new String[] { "New Delhi", "North Delhi", "South Delhi", "West Delhi" });
                locationData.put("Goa", new String[] { "North Goa", "South Goa", "Panaji" });
                locationData.put("Gujarat", new String[] { "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar" });
                locationData.put("Haryana", new String[] { "Gurugram", "Faridabad", "Panipat", "Ambala" });
                locationData.put("Himachal Pradesh", new String[] { "Shimla", "Manali", "Dharamshala" });
                locationData.put("Jammu and Kashmir", new String[] { "Srinagar", "Jammu", "Anantnag" });
                locationData.put("Jharkhand", new String[] { "Ranchi", "Jamshedpur", "Dhanbad" });
                locationData.put("Karnataka",
                        new String[] { "Bengaluru", "Mysuru", "Hubballi", "Mangaluru", "Belagavi" });
                locationData.put("Kerala", new String[] { "Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur" });
                locationData.put("Ladakh", new String[] { "Leh", "Kargil" });
                locationData.put("Lakshadweep", new String[] { "Kavaratti" });
                locationData.put("Madhya Pradesh", new String[] { "Indore", "Bhopal", "Jabalpur", "Gwalior" });
                locationData.put("Maharashtra", new String[] { "Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad" });
                locationData.put("Manipur", new String[] { "Imphal" });
                locationData.put("Meghalaya", new String[] { "Shillong" });
                locationData.put("Mizoram", new String[] { "Aizawl" });
                locationData.put("Nagaland", new String[] { "Kohima", "Dimapur" });
                locationData.put("Odisha", new String[] { "Bhubaneswar", "Cuttack", "Rourkela", "Sambalpur" });
                locationData.put("Puducherry", new String[] { "Puducherry", "Karaikal" });
                locationData.put("Punjab", new String[] { "Ludhiana", "Amritsar", "Jalandhar", "Patiala" });
                locationData.put("Rajasthan", new String[] { "Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner" });
                locationData.put("Sikkim", new String[] { "Gangtok" });
                locationData.put("Tamil Nadu",
                        new String[] { "Chennai", "Coimbatore", "Madurai", "Salem", "Tiruchirappalli" });
                locationData.put("Telangana", new String[] { "Hyderabad", "Warangal", "Nizamabad", "Khammam" });
                locationData.put("Tripura", new String[] { "Agartala" });
                locationData.put("Uttar Pradesh",
                        new String[] { "Lucknow", "Kanpur", "Varanasi", "Agra", "Meerut", "Noida" });
                locationData.put("Uttarakhand", new String[] { "Dehradun", "Haridwar", "Nainital" });
                locationData.put("West Bengal", new String[] { "Kolkata", "Howrah", "Darjeeling", "Siliguri" });

                for (Map.Entry<String, String[]> entry : locationData.entrySet()) {
                    String stateName = entry.getKey();
                    String[] districts = entry.getValue();

                    // Insert State
                    try (java.sql.PreparedStatement stateStmt = connection.prepareStatement(
                            "INSERT INTO states (name) VALUES (?)", Statement.RETURN_GENERATED_KEYS)) {
                        stateStmt.setString(1, stateName);
                        stateStmt.executeUpdate();

                        long stateId;
                        try (ResultSet generatedKeys = stateStmt.getGeneratedKeys()) {
                            if (generatedKeys.next()) {
                                stateId = generatedKeys.getLong(1);

                                // Insert Districts
                                for (String districtName : districts) {
                                    try (java.sql.PreparedStatement distStmt = connection
                                            .prepareStatement("INSERT INTO districts (name, state_id) VALUES (?, ?)")) {
                                        distStmt.setString(1, districtName);
                                        distStmt.setLong(2, stateId);
                                        distStmt.executeUpdate();
                                    }
                                }
                            }
                        }
                    }
                }
                System.out.println("✅ All 36 States/UTs and major Districts initialized!");
            }
        } catch (Exception e) {
            System.err.println("⚠️ Failed to initialize locations: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private void createBatchTraceTable(Statement stmt) throws Exception {
        String sql = """
                CREATE TABLE IF NOT EXISTS batch_trace (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    batch_id VARCHAR(255) NOT NULL,
                    farmer_id VARCHAR(255),
                    crop_id VARCHAR(255),
                    status VARCHAR(100) NOT NULL,
                    changed_by VARCHAR(255),
                    location VARCHAR(255),
                    remarks TEXT,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
                """;
        stmt.execute(sql);
    }

    private void createNotificationsTable(Statement stmt) throws Exception {
        String sql = """
                CREATE TABLE IF NOT EXISTS notifications (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    user_id VARCHAR(255) NOT NULL,
                    user_role VARCHAR(50) NOT NULL,
                    title VARCHAR(255) NOT NULL,
                    message TEXT,
                    notification_type VARCHAR(100) NOT NULL,
                    entity_id VARCHAR(255),
                    is_read BOOLEAN DEFAULT FALSE,
                    related_ticket_id VARCHAR(255),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
                """;
        stmt.execute(sql);
    }

    private void createCropsTable(Statement stmt) throws Exception {
        String sql = """
                CREATE TABLE IF NOT EXISTS crops (
                    crop_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    farmer_id VARCHAR(255) NOT NULL,
                    batch_id VARCHAR(255) NOT NULL UNIQUE,
                    crop_name VARCHAR(255) NOT NULL,
                    crop_type VARCHAR(255),
                    price DOUBLE,
                    quantity DOUBLE,
                    quality_grade VARCHAR(50),
                    location VARCHAR(255),
                    actual_harvest_date VARCHAR(255),
                    qr_code_url TEXT,
                    description TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                    status VARCHAR(255),
                    is_blocked BOOLEAN DEFAULT FALSE,
                    INDEX idx_farmer_id (farmer_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
                """;

        stmt.execute(sql);
    }

    private void createListingsTable(Statement stmt) throws Exception {
        String sql = """
                CREATE TABLE IF NOT EXISTS listings (
                    listing_id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    crop_id BIGINT NOT NULL,
                    farmer_id VARCHAR(255) NOT NULL,
                    batch_id VARCHAR(255),
                    distributor_id VARCHAR(255),
                    price DOUBLE,
                    quantity DOUBLE,
                    status VARCHAR(50) DEFAULT 'ACTIVE',
                    farmer_profit DOUBLE DEFAULT 0,
                    distributor_profit DOUBLE DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    INDEX idx_crop_id (crop_id),
                    INDEX idx_farmer_id (farmer_id),
                    INDEX idx_batch_id (batch_id)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
                """;

        stmt.execute(sql);
    }

    private void createBatchRecordsTable(Statement stmt) throws Exception {
        String sql = """
                CREATE TABLE IF NOT EXISTS batch_records (
                    batch_id VARCHAR(255) PRIMARY KEY,
                    farmer_id VARCHAR(255),
                    distributor_id VARCHAR(255),
                    crop_id BIGINT,
                    crop_type VARCHAR(255),
                    total_quantity DOUBLE,
                    avg_quality_score DOUBLE,
                    harvest_date DATE,
                    status VARCHAR(50) DEFAULT 'PLANTED',
                    is_blocked BOOLEAN DEFAULT FALSE,
                    rejected_by VARCHAR(255),
                    reject_reason VARCHAR(500),
                    rejection_reason VARCHAR(500),
                    qr_code_url VARCHAR(1024),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
                """;

        stmt.execute(sql);
    }

    private void initializeDefaultAdmin() {
        // Default credentials as per request
        String adminEmail = "admin@farmchainx.com";
        String adminPassword = "password123";

        User existingAdmin = userRepository.findFirstByEmail(adminEmail).orElse(null);

        if (existingAdmin == null) {
            System.out.println("👤 No default admin found. Creating one...");
            User admin = new User();
            admin.setId("ADM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            admin.setName("System Admin");
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            admin.setBlocked(false);
            admin.setVerified(true);
            admin.setPhone("9876543210");
            LocalDateTime accurateJoinedDate = LocalDateTime.of(2026, 3, 26, 12, 0);
            admin.setCreatedAt(accurateJoinedDate); // Accurate date: 26/03/26
            userRepository.save(admin);
            System.out.println("✅ Default admin created: " + adminEmail + " / " + adminPassword);
        } else {
            System.out.println(
                    "👤 Default admin already exists: " + adminEmail + ". Ensuring correct role and password...");
            existingAdmin.setRole("ADMIN");
            existingAdmin.setPassword(passwordEncoder.encode(adminPassword));
            existingAdmin.setVerified(true);
            if (existingAdmin.getPhone() == null) {
                existingAdmin.setPhone("0000000000");
            }
            userRepository.save(existingAdmin);
            System.out.println("✅ Default admin credentials updated.");
        }
    }
}
