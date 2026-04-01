---
description: Troubleshoot MySQL Connection Timeout in Spring Boot
---
# Workflow: MySQL Connection Timeout Troubleshooting

1. **Verify MySQL Server is Running**
   - Open a terminal and run `mysql -u root -p` (or appropriate user) to ensure the server is up.
   - Check that the database `farmchainx` exists.

2. **Check Network Connectivity**
   - From the machine running the Spring Boot app, ping the MySQL host (`localhost` or remote IP).
   - Use `telnet <host> 3306` or `nc -zv <host> 3306` to confirm the port is reachable.

3. **Validate JDBC URL**
   - Open `src/main/resources/application.properties`.
   - Ensure `spring.datasource.url` points to the correct host, port, and database name.
   - Example: `spring.datasource.url=jdbc:mysql://localhost:3306/farmchainx?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true`
   - If MySQL is remote, replace `localhost` with the actual IP or hostname.

4. **Check Credentials**
   - Verify `spring.datasource.username` and `spring.datasource.password` are correct.
   - Ensure the user has privileges to connect from the app's host.

5. **Increase Connection Timeout (Optional)**
   - In `application.properties`, adjust HikariCP timeout settings:
     ```properties
     spring.datasource.hikari.connection-timeout=30000   # 30 seconds
     spring.datasource.hikari.maximum-pool-size=20
     ```
   - This gives the driver more time to establish the connection.

6. **Enable Detailed Logging**
   - Add the following to `application.properties` to get more insight:
     ```properties
     logging.level.com.zaxxer.hikari=DEBUG
     logging.level.org.hibernate.tool.hbm2ddl=DEBUG
     logging.level.com.FarmChainX=DEBUG
     ```
   - Restart the application and review logs for connection attempts.

7. **Test Connection Programmatically**
   - Create a simple Spring component to test the DataSource:
     ```java
     @Component
     public class DataSourceTester implements CommandLineRunner {
         @Autowired
         private DataSource dataSource;

         @Override
         public void run(String... args) throws Exception {
             try (Connection conn = dataSource.getConnection()) {
                 System.out.println("Connection successful: " + conn.getMetaData().getURL());
             }
         }
     }
     ```
   - Run the app; if it prints a success message, the connection works.

8. **Check MySQL Server Configuration**
   - Ensure `bind-address` in `my.cnf` allows connections (e.g., `0.0.0.0` for all interfaces).
   - Verify `max_connections` is not exhausted.

9. **Firewall / Security Groups**
   - If MySQL runs on a different machine, confirm firewalls allow inbound traffic on port 3306.

10. **Review Stack Trace**
    - The `java.net.SocketTimeoutException: Read timed out` indicates the client could not read data within the default timeout.
    - After applying the above steps, the issue should be resolved.

**End of Workflow**
