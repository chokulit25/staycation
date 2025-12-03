<?php
/**
 * Database Diagnostic Script
 */

$host = 'localhost';
$username = 'root';
$password = '';

try {
    // Connect without specifying database
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    echo "<h2>Available Databases:</h2>";
    $stmt = $pdo->query("SHOW DATABASES");
    $databases = $stmt->fetchAll(PDO::FETCH_COLUMN);

    echo "<ul>";
    foreach ($databases as $db) {
        echo "<li>" . htmlspecialchars($db) . "</li>";
    }
    echo "</ul>";

    // Check for staycation databases
    echo "<h3>Looking for StaycationHaven database...</h3>";
    $found = false;
    $dbName = '';

    foreach ($databases as $db) {
        if (stripos($db, 'staycation') !== false) {
            echo "<p style='color: green;'>✅ Found: <strong>$db</strong></p>";
            $found = true;
            $dbName = $db;
        }
    }

    if (!$found) {
        echo "<p style='color: orange;'>⚠️ No database with 'staycation' in the name found.</p>";
        echo "<p>Creating database 'staycation_haven'...</p>";

        $pdo->exec("CREATE DATABASE IF NOT EXISTS staycation_haven CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        echo "<p style='color: green;'>✅ Database 'staycation_haven' created!</p>";
        $dbName = 'staycation_haven';
    }

    if ($dbName) {
        echo "<h3>Now creating deliverables table in: $dbName</h3>";
        $pdo->exec("USE $dbName");

        $query = "CREATE TABLE IF NOT EXISTS deliverables (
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
        echo "<p style='color: green;'>✅ Deliverables table created successfully!</p>";
        echo "<p><a href='admin/csr-dashboard.html'>Go to CSR Dashboard</a></p>";
    }

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Error</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
}
?>
