<?php
require_once __DIR__ . '/../config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Adding guest_id_photo column to bookings table...\n";

    // Add guest_id_photo column
    $query = "ALTER TABLE bookings ADD COLUMN guest_id_photo VARCHAR(255) NULL AFTER payment_proof";
    $db->execute($query, []);

    echo "✅ Successfully added guest_id_photo column to bookings table\n";

} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
