<?php
/**
 * Migration Script: Add guest_facebook column to bookings table
 * Run this file once to add the Facebook contact field
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new Database();

    // Check if column already exists
    $checkQuery = "SHOW COLUMNS FROM bookings LIKE 'guest_facebook'";
    $result = $db->queryWithColumns($checkQuery);

    if ($result && count($result) > 0) {
        echo "✅ Column 'guest_facebook' already exists in bookings table.\n";
        exit(0);
    }

    // Add guest_facebook column after guest_phone
    $query = "ALTER TABLE bookings
              ADD COLUMN guest_facebook VARCHAR(255) NULL
              AFTER guest_phone";

    $db->execute($query, []);

    echo "✅ Successfully added 'guest_facebook' column to bookings table!\n";
    echo "\nGuests can now provide Facebook contact information as an alternative.\n";

} catch (Exception $e) {
    echo "❌ Error adding column: " . $e->getMessage() . "\n";
}
?>
