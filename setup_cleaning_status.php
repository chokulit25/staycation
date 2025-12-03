<?php
/**
 * Setup Script for Cleaning Status Tracking
 * Run this file once to add cleaning status columns to bookings table
 */

require_once __DIR__ . '/php/config/database_mysql.php';

try {
    $db = new MySQLCLI();

    echo "Setting up cleaning status tracking...\n\n";

    // Add cleaning status columns to bookings table
    $columns = [
        'cleaning_status' => "ALTER TABLE bookings ADD COLUMN cleaning_status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending'",
        'assigned_cleaner_id' => "ALTER TABLE bookings ADD COLUMN assigned_cleaner_id INT NULL"
    ];

    foreach ($columns as $columnName => $query) {
        try {
            $db->execute($query, []);
            echo "✅ Column {$columnName} added to bookings table!\n";
        } catch (Exception $e) {
            // Column might already exist
            if (strpos($e->getMessage(), 'Duplicate column name') !== false ||
                strpos($e->getMessage(), 'duplicate column name') !== false) {
                echo "ℹ️  Column {$columnName} already exists in bookings table.\n";
            } else {
                echo "⚠️  Error adding column {$columnName}: " . $e->getMessage() . "\n";
            }
        }
    }

    // Add foreign key constraint for assigned_cleaner_id
    try {
        $fkQuery = "ALTER TABLE bookings
                    ADD CONSTRAINT fk_assigned_cleaner
                    FOREIGN KEY (assigned_cleaner_id) REFERENCES users(id)
                    ON DELETE SET NULL";
        $db->execute($fkQuery, []);
        echo "✅ Foreign key constraint added for assigned_cleaner_id!\n";
    } catch (Exception $e) {
        if (strpos($e->getMessage(), 'Duplicate foreign key') !== false ||
            strpos($e->getMessage(), 'already exists') !== false) {
            echo "ℹ️  Foreign key constraint already exists.\n";
        } else {
            echo "⚠️  Error adding foreign key: " . $e->getMessage() . "\n";
        }
    }

    echo "\n✅ Cleaning status tracking setup completed successfully!\n";
    echo "\nYou can now use:\n";
    echo "- Cleaner assignment in CSR dashboard\n";
    echo "- Cleaning status tracking (pending, in_progress, completed)\n";
    echo "- Cleaner task management\n";

} catch (Exception $e) {
    echo "❌ Error during setup: " . $e->getMessage() . "\n";
    error_log("Cleaning status setup error: " . $e->getMessage());
}
?>
