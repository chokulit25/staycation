<?php
require_once __DIR__ . '/../config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Adding guest_ids column to bookings table...\n";

    // Add guest_ids column to store JSON data of guest ID file paths
    $query = "ALTER TABLE bookings ADD COLUMN guest_ids TEXT NULL AFTER guest_id_photo";
    $db->execute($query, []);

    echo "✅ Successfully added guest_ids column to bookings table\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
