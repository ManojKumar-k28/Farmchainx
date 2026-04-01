import java.sql.*;

public class DBCheck {
    public static void main(String[] args) throws Exception {
        String url = "jdbc:mysql://localhost:3306/farmchainx";
        String user = "root";
        String password = "";

        try (Connection conn = DriverManager.getConnection(url, user, password)) {
            System.out.println("✅ Connected to database");
            DatabaseMetaData meta = conn.getMetaData();
            ResultSet rs = meta.getColumns(null, null, "orders", null);
            System.out.println("Columns in 'orders' table:");
            while (rs.next()) {
                System.out.println(" - " + rs.getString("COLUMN_NAME") + " (" + rs.getString("TYPE_NAME") + ")");
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
