<?php
/**
 * Setup Script for Deliverables Table
 * Run this file once to create the deliverables table
 */

// Database credentials
$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

try {
    // Direct PDO connection
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Drop table if exists to recreate with new structure
    $pdo->exec("DROP TABLE IF EXISTS deliverables");

    // Create deliverables table
    $query = "CREATE TABLE deliverables (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id VARCHAR(50) NOT NULL,
        item_name VARCHAR(100) NOT NULL,
        item_price DECIMAL(10,2) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        status VARCHAR(20) DEFAULT 'pending',
        completed_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_booking_id (booking_id),
        INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

    $pdo->exec($query);

    echo "<h2 style='color: green;'>✅ Deliverables table created successfully!</h2>";
    echo "<p>You can now use the deliverables feature in CSR and Guest Assistance portals.</p>";
    echo "<p><a href='admin/csr-dashboard.html'>Go to CSR Dashboard</a></p>";

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Error creating table</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
}
?>
