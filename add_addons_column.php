<?php
/**
 * Add add_ons column to bookings table
 */

$host = 'localhost';
$dbname = 'staycation_haven';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Check if column already exists
    $checkQuery = "SHOW COLUMNS FROM bookings LIKE 'add_ons'";
    $result = $pdo->query($checkQuery);

    if ($result->rowCount() > 0) {
        echo "<h2 style='color: orange;'>⚠️ Column 'add_ons' already exists in bookings table</h2>";
    } else {
        // Add the add_ons column
        $alterQuery = "ALTER TABLE bookings ADD COLUMN add_ons TEXT NULL AFTER special_requests";
        $pdo->exec($alterQuery);

        echo "<h2 style='color: green;'>✅ Successfully added 'add_ons' column to bookings table!</h2>";
        echo "<p>The column has been added as TEXT type to store JSON data of selected add-ons.</p>";
    }

    echo "<p><a href='admin/csr-dashboard.html'>Go to CSR Dashboard</a></p>";

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Error adding column</h2>";
    echo "<p>" . $e->getMessage() . "</p>";
}
?>
